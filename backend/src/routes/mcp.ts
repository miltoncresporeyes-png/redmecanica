import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { VISIBLE_PROVIDER_STATUSES, isProviderVerified } from '../lib/providerStatus.js';
import { effectivePlan, isPaidPlan } from '../lib/plans.js';

/**
 * Servidor MCP público y de solo lectura (Streamable HTTP, sin estado, JSON-RPC 2.0).
 * Expone únicamente datos de vitrinas publicadas: nunca correo, documentos ni userId.
 */
const router = Router();

const PROTOCOL_VERSION = '2025-06-18';
const SITE = 'https://redmecanica.cl';

const TOOLS = [
  {
    name: 'search_providers',
    title: 'Buscar prestadores automotrices',
    description:
      'Busca vitrinas publicadas de prestadores (mecánicos, talleres, grúas, seguros) en Chile. Contactar es gratis y directo por teléfono o WhatsApp.',
    inputSchema: {
      type: 'object',
      properties: {
        commune: { type: 'string', description: 'Comuna, p. ej. "Maipú"' },
        type: { type: 'string', enum: ['MECHANIC', 'WORKSHOP', 'TOWING', 'INSURANCE'], description: 'Tipo de prestador' },
        query: { type: 'string', description: 'Texto libre: especialidad o nombre del negocio' },
        verifiedOnly: { type: 'boolean', description: 'Solo vitrinas verificadas' },
        limit: { type: 'integer', minimum: 1, maximum: 20, description: 'Máximo de resultados (por defecto 10)' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_provider',
    title: 'Ver vitrina de un prestador',
    description: 'Devuelve la vitrina pública de un prestador por su id.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Id del prestador' } },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_site_info',
    title: 'Información de RedMecánica',
    description: 'Qué es RedMecánica, cómo funciona y cómo contactar al equipo.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
] as const;

const SELECT = {
  id: true, type: true, status: true, businessName: true, bio: true, specialties: true,
  experience: true, commune: true, region: true, phone: true, website: true,
  user: { select: { name: true } },
  subscription: { select: { plan: true, status: true, endDate: true } },
} as const;

const toPublic = (p: any) => ({
  id: p.id,
  name: p.businessName || p.user?.name || null,
  type: p.type,
  verified: isProviderVerified(p.status),
  plan: effectivePlan(p.subscription),
  commune: p.commune,
  region: p.region,
  specialties: p.specialties,
  experienceYears: p.experience,
  bio: p.bio,
  phone: p.phone,
  website: p.website,
  url: `${SITE}/proveedor/${p.id}`,
});

const searchSchema = z.object({
  commune: z.string().trim().max(80).optional(),
  type: z.enum(['MECHANIC', 'WORKSHOP', 'TOWING', 'INSURANCE']).optional(),
  query: z.string().trim().max(100).optional(),
  verifiedOnly: z.boolean().optional(),
  limit: z.number().int().min(1).max(20).optional(),
});

const text = (data: unknown, isError = false) => ({
  content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data) }],
  ...(isError ? { isError: true } : {}),
});

async function callTool(name: string, args: unknown) {
  if (name === 'search_providers') {
    const a = searchSchema.safeParse(args ?? {});
    if (!a.success) return text('Parámetros inválidos.', true);
    const { commune, type, query, verifiedOnly, limit = 10 } = a.data;
    const rows = await prisma.serviceProvider.findMany({
      where: {
        status: verifiedOnly ? 'APPROVED' : { in: [...VISIBLE_PROVIDER_STATUSES] },
        ...(type ? { type } : {}),
        ...(commune ? { commune: { contains: commune, mode: 'insensitive' as const } } : {}),
        ...(query
          ? {
              OR: [
                { businessName: { contains: query, mode: 'insensitive' as const } },
                { specialties: { contains: query, mode: 'insensitive' as const } },
                { bio: { contains: query, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      },
      select: SELECT,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const paid = (p: any) => Number(isPaidPlan(p.subscription));
    const sorted = [...rows].sort((x, y) => paid(y) - paid(x)).slice(0, limit).map(toPublic);
    return text({ count: sorted.length, providers: sorted });
  }
  if (name === 'get_provider') {
    const a = z.object({ id: z.string().min(1).max(64) }).safeParse(args);
    if (!a.success) return text('Falta el id del prestador.', true);
    const p = await prisma.serviceProvider.findFirst({
      where: { id: a.data.id, status: { in: [...VISIBLE_PROVIDER_STATUSES] } },
      select: SELECT,
    });
    return p ? text(toPublic(p)) : text('Prestador no encontrado.', true);
  }
  if (name === 'get_site_info') {
    return text({
      name: 'RedMecánica',
      description: 'Marketplace automotriz de Chile: mecánicos a domicilio, talleres, grúas y seguros.',
      pricing: 'Buscar, comparar y contactar es gratis; no se cobra comisión.',
      website: SITE,
      contact: { email: 'contacto@redmecanica.cl', whatsapp: '+56983414730' },
      llms: `${SITE}/llms.txt`,
    });
  }
  return null;
}

const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

router.post('/', async (req, res) => {
  const msg = req.body;
  if (!msg || typeof msg !== 'object' || Array.isArray(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return res.status(400).json(rpcError(null, -32600, 'Solicitud JSON-RPC inválida'));
  }
  const { id, method, params } = msg;
  if (id === undefined) return res.status(202).end(); // notificación

  try {
    switch (method) {
      case 'initialize':
        return res.json({
          jsonrpc: '2.0', id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: 'redmecanica', title: 'RedMecánica', version: '1.0.0' },
            instructions: 'Herramientas de solo lectura para buscar prestadores automotrices en Chile.',
          },
        });
      case 'ping':
        return res.json({ jsonrpc: '2.0', id, result: {} });
      case 'tools/list':
        return res.json({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      case 'tools/call': {
        const result = await callTool(String(params?.name ?? ''), params?.arguments);
        if (!result) return res.json(rpcError(id, -32602, 'Herramienta desconocida'));
        return res.json({ jsonrpc: '2.0', id, result });
      }
      default:
        return res.json(rpcError(id, -32601, 'Método no soportado'));
    }
  } catch (error) {
    console.error('MCP error:', error);
    return res.json(rpcError(id, -32603, 'Error interno'));
  }
});

// Sin streaming SSE: el servidor responde solo a POST.
router.get('/', (_req, res) => res.status(405).set('Allow', 'POST').json(rpcError(null, -32000, 'Usa POST')));

export default router;
