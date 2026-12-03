import { get, put } from '@vercel/blob';
import { createHash, timingSafeEqual } from 'node:crypto';
import seed from './_seed.js';

const PATH = 'magic-money/data.json';
const sha = (s) => createHash('sha256').update(String(s)).digest();

function authorized(req) {
  const expected = process.env.APP_PASSWORD;
  const given = req.headers['x-app-password'];
  if (!expected || typeof given !== 'string') return false;
  return timingSafeEqual(sha(expected), sha(given));
}

async function readData() {
  const res = await get(PATH, { access: 'private', useCache: false });
  if (!res || res.statusCode !== 200) return null;
  return JSON.parse(await new Response(res.stream).text());
}

async function writeData(data) {
  await put(PATH, JSON.stringify(data), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}

function valid(d) {
  return d && typeof d === 'object' && Array.isArray(d.items) && Array.isArray(d.entradas)
    && typeof d.saldoInicial === 'number' && d.items.length < 5000 && d.entradas.length < 5000;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!authorized(req)) {
    await new Promise((r) => setTimeout(r, 400));
    return res.status(401).json({ error: 'senha incorreta' });
  }
  try {
    if (req.method === 'GET') {
      let data = await readData();
      if (!data) { data = seed; await writeData(data); }
      return res.status(200).json(data);
    }
    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!valid(body)) return res.status(400).json({ error: 'dados inválidos' });
      const current = (await readData()) || seed;
      if (body.rev !== current.rev) return res.status(409).json({ error: 'conflito', current });
      const next = { ...body, rev: current.rev + 1 };
      await writeData(next);
      return res.status(200).json({ rev: next.rev });
    }
    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'método não permitido' });
  } catch (err) {
    console.error('data api error', err);
    return res.status(500).json({ error: 'erro no servidor' });
  }
}
