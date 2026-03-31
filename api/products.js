import { put, del } from '@vercel/blob';
import { readFile } from 'node:fs/promises';
import formidable from 'formidable';
import { getProducts, saveProducts } from './_lib/storage.js';

export const config = {
  api: {
    bodyParser: false
  }
};

function unauthorized(res) {
  res.status(401).json({ error: 'Unauthorized' });
}

function withCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,x-admin-key');
}

function verifyAdminFromHeader(req) {
  const expected = process.env.ADMIN_SECRET;
  if (!expected) return false;
  const incoming = req.headers['x-admin-key'];
  return incoming && incoming === expected;
}

export default async function handler(req, res) {
  withCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const products = await getProducts();
    return res.status(200).json({ products });
  }

  if (req.method === 'POST') {
    const { fields, files } = await new Promise((resolve, reject) => {
      const form = formidable({ multiples: false });
      form.parse(req, (error, parsedFields, parsedFiles) => {
        if (error) return reject(error);
        resolve({ fields: parsedFields, files: parsedFiles });
      });
    });

    const adminKey = String(fields.adminKey?.[0] || '');
    if (!process.env.ADMIN_SECRET || adminKey !== process.env.ADMIN_SECRET) {
      return unauthorized(res);
    }

    const imageFile = files.image?.[0];
    const name = String(fields.name?.[0] || '').trim();
    const description = String(fields.description?.[0] || '').trim();
    const price = Number(fields.price?.[0] || 0);

    if (!imageFile) {
      return res.status(400).json({ error: 'Image is required.' });
    }
    if (!name) {
      return res.status(400).json({ error: 'Product name is required.' });
    }

    const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const extension = String(imageFile.originalFilename || 'jpg').split('.').pop() || 'jpg';
    const fileName = `products/${Date.now()}-${safeName || 'item'}.${extension}`;
    const fileBuffer = await readFile(imageFile.filepath);
    const upload = await put(fileName, fileBuffer, {
      access: 'public',
      token: process.env.BLOB_READ_WRITE_TOKEN
    });

    const next = await getProducts();
    const newProduct = {
      id: `p-${Date.now()}`,
      name,
      price,
      description,
      image: upload.url
    };
    const updated = [newProduct, ...next];
    await saveProducts(updated);

    return res.status(201).json({ product: newProduct });
  }

  if (req.method === 'DELETE') {
    if (!verifyAdminFromHeader(req)) return unauthorized(res);

    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Missing product id.' });

    const current = await getProducts();
    const product = current.find((item) => item.id === id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const updated = current.filter((item) => item.id !== id);
    await saveProducts(updated);

    if (typeof product.image === 'string' && product.image.includes('blob.vercel-storage.com')) {
      await del(product.image, { token: process.env.BLOB_READ_WRITE_TOKEN });
    }

    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed.' });
}
