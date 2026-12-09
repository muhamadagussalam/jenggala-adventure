/**
 * Netlify Function — /api/*
 * -------------------------
 * Menjembatani aplikasi React dengan Google Apps Script + Google Sheets.
 *
 * Environment variables (Netlify > Site configuration > Environment variables):
 *   SHEET_API_URL     URL Web App Apps Script yang berakhiran /exec
 *   SHEET_API_SECRET  secret yang sama dengan Script Property di Apps Script
 *   SESSION_SECRET    string acak panjang untuk menandatangani token sesi
 *
 * Token sesi ditandatangani di server (HMAC-SHA256). Password tidak pernah
 * disimpan di browser dan tidak pernah dikirim balik oleh Apps Script.
 */

import { createHmac, timingSafeEqual } from 'node:crypto'

const SESSION_TTL_MS = 12 * 60 * 60 * 1000 // 12 jam

const ROLE_ALL = ['Pemilik', 'Admin', 'Staf']
const ROLE_ADMIN = ['Pemilik', 'Admin']
const ROLE_OWNER = ['Pemilik']

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
    body: JSON.stringify(payload),
  }
}

function fail(statusCode, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  throw error
}

function parseBody(event) {
  if (!event.body) return {}
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body
  try {
    return JSON.parse(raw)
  } catch {
    fail(400, 'Body permintaan bukan JSON yang valid.')
  }
}

function actionFromPath(event) {
  const parts = String(event.path || '')
    .split('/')
    .filter(Boolean)
  const last = parts[parts.length - 1] || ''
  if (!last || last === 'api') fail(404, 'Aksi API tidak ditemukan.')
  return last
}

function b64url(value) {
  return Buffer.from(value).toString('base64url')
}

function sign(body) {
  const secret = process.env.SESSION_SECRET
  if (!secret) fail(500, 'SESSION_SECRET belum diatur di environment Netlify.')
  return createHmac('sha256', secret).update(body).digest('base64url')
}

function createToken(user) {
  const payload = {
    sub: user.id_pengguna,
    nama: user.nama,
    username: user.username,
    peran: user.peran,
    exp: Date.now() + SESSION_TTL_MS,
  }
  const body = b64url(JSON.stringify(payload))
  return `${body}.${sign(body)}`
}

function readToken(event) {
  const header = event.headers?.authorization || event.headers?.Authorization || ''
  const match = String(header).match(/^Bearer\s+(.+)$/i)
  if (!match) fail(401, 'Sesi tidak ditemukan. Silakan masuk kembali.')

  const [body, signature] = match[1].split('.')
  if (!body || !signature) fail(401, 'Token sesi tidak valid.')

  const expected = sign(body)
  const given = Buffer.from(signature)
  const wanted = Buffer.from(expected)
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
    fail(401, 'Token sesi tidak valid.')
  }

  let payload
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
  } catch {
    fail(401, 'Token sesi tidak valid.')
  }
  if (!payload?.exp || payload.exp < Date.now()) {
    fail(401, 'Sesi berakhir. Silakan masuk kembali.')
  }
  return payload
}

function requireRole(user, roles) {
  if (!roles.includes(user?.peran)) {
    fail(403, 'Peran Anda tidak diizinkan untuk tindakan ini.')
  }
}

function authorize(action, body, user) {
  if (action === 'load' || action === 'createSewa' || action === 'createPengembalian') return

  if (action === 'save') {
    if (body.table === 'pengguna') requireRole(user, ROLE_OWNER)
    else if (body.table === 'barang' || body.table === 'sewa') requireRole(user, ROLE_ADMIN)
    else requireRole(user, ROLE_ALL)
    return
  }

  if (action === 'delete') {
    if (!['pengguna', 'barang', 'pelanggan'].includes(body.table)) {
      fail(403, 'Tabel ini tidak bisa dihapus langsung.')
    }
    requireRole(user, ROLE_OWNER)
    return
  }

  if (action === 'saveSettings') {
    requireRole(user, ROLE_ADMIN)
    return
  }

  if (action === 'resetDemo') {
    requireRole(user, ROLE_OWNER)
    return
  }

  fail(404, 'Aksi API tidak dikenal.')
}

async function callSheet(action, payload = {}, defaultStatus = 400) {
  const url = process.env.SHEET_API_URL
  const secret = process.env.SHEET_API_SECRET
  if (!url || !secret) {
    fail(500, 'SHEET_API_URL atau SHEET_API_SECRET belum diatur di environment Netlify.')
  }

  let response
  try {
    response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret, action, ...payload }),
    })
  } catch (error) {
    fail(502, `Tidak bisa menghubungi Google Apps Script: ${error.message}`)
  }

  const text = await response.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    fail(
      502,
      'Respons Apps Script tidak valid. Pastikan Web App dideploy dengan akses "Anyone" dan URL berakhiran /exec.',
    )
  }

  if (!data.ok) {
    fail(defaultStatus, data.error || 'Permintaan ditolak oleh Google Sheets.')
  }
  return data
}

export async function handler(event) {
  try {
    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
        },
        body: '',
      }
    }

    if (event.httpMethod !== 'POST') {
      return json(405, { error: 'Gunakan metode POST.' })
    }

    const action = actionFromPath(event)
    const body = parseBody(event)

    if (action === 'login') {
      if (!body.username || !body.password) {
        return json(400, { error: 'Username dan password wajib diisi.' })
      }
      const result = await callSheet(
        'login',
        { username: String(body.username).trim(), password: String(body.password) },
        401,
      )
      if (!result.user) fail(401, 'Username atau password salah.')
      return json(200, { token: createToken(result.user), user: result.user })
    }

    const user = readToken(event)
    authorize(action, body, user)

    if (action === 'load') {
      const result = await callSheet('load', { actor: user })
      return json(200, result.data)
    }

    if (action === 'save') {
      if (!body.table || typeof body.table !== 'string') fail(400, 'Tabel wajib diisi.')
      const result = await callSheet('save', {
        table: body.table,
        row: body.row || {},
        actor: user,
      })
      return json(200, { row: result.row })
    }

    if (action === 'delete') {
      if (!body.table || !body.id) fail(400, 'Tabel dan ID wajib diisi.')
      const result = await callSheet('delete', {
        table: body.table,
        id: body.id,
        actor: user,
      })
      return json(200, result)
    }

    if (action === 'saveSettings') {
      const result = await callSheet('saveSettings', {
        values: body.values || {},
        actor: user,
      })
      return json(200, { pengaturan: result.pengaturan })
    }

    if (action === 'createSewa') {
      const result = await callSheet('createSewa', { ...body, actor: user })
      return json(200, result)
    }

    if (action === 'createPengembalian') {
      const result = await callSheet('createPengembalian', { ...body, actor: user })
      return json(200, result)
    }

    if (action === 'resetDemo') {
      const result = await callSheet('resetDemo', { actor: user })
      return json(200, result.data)
    }

    return json(404, { error: 'Aksi API tidak dikenal.' })
  } catch (error) {
    const status = error.statusCode || 500
    if (status >= 500) console.error('[api]', error)
    return json(status, { error: error.message || 'Terjadi kesalahan di server.' })
  }
}
