import https from 'https';

const EHRM_BASE_URL = process.env.EHRM_BASE_URL || 'https://ehrm.cilanka.com/api/v1';
const EHRM_USERNAME = process.env.EHRM_USERNAME || 'api_client';
const EHRM_PASSWORD = process.env.EHRM_PASSWORD || 'ApiClient@2026!';

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

let cachedToken = null;
let tokenFetchedAt = 0;
let tokenPromise = null;
const TOKEN_TTL_MS = 25 * 60 * 1000; // 25 minutes

const employeeCache = new Map();
const EMPLOYEE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const NEGATIVE_TTL_MS = 60 * 1000; // 1 minute for not-found only

function httpsRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: options.method || 'GET',
        headers: options.headers || {},
        agent: httpsAgent,
        timeout: 8000
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            buffer
          });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('eHRM request timeout'));
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function getEhrmToken(forceRefresh = false) {
  if (!forceRefresh && cachedToken && Date.now() - tokenFetchedAt < TOKEN_TTL_MS) {
    return cachedToken;
  }

  if (tokenPromise) {
    return tokenPromise;
  }

  tokenPromise = (async () => {
    try {
      const res = await httpsRequest(`${EHRM_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: EHRM_USERNAME,
          password: EHRM_PASSWORD
        })
      });

      if (res.status < 200 || res.status >= 300) {
        throw new Error(`eHRM auth failed with status ${res.status}`);
      }

      const json = JSON.parse(res.buffer.toString('utf8'));
      const token = json?.data?.token || json?.token || json?.access_token || json?.accessToken;
      if (!token) {
        throw new Error('eHRM auth response did not include a token');
      }

      cachedToken = token;
      tokenFetchedAt = Date.now();
      return cachedToken;
    } finally {
      tokenPromise = null;
    }
  })();

  return tokenPromise;
}

export async function getEmployeeByEpf(rawEpf) {
  if (!rawEpf) return null;
  const epf = String(rawEpf).trim().toUpperCase();
  if (!epf) return null;

  const cached = employeeCache.get(epf);
  if (cached) {
    const ttl = cached.value ? EMPLOYEE_TTL_MS : NEGATIVE_TTL_MS;
    if (Date.now() - cached.fetchedAt < ttl) {
      return cached.value;
    }
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      let token = await getEhrmToken(attempt > 0);
      let res = await httpsRequest(`${EHRM_BASE_URL}/employees/${encodeURIComponent(epf)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.status === 401) {
        token = await getEhrmToken(true);
        res = await httpsRequest(`${EHRM_BASE_URL}/employees/${encodeURIComponent(epf)}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }

      if (res.status === 404) {
        employeeCache.set(epf, { value: null, fetchedAt: Date.now() });
        return null;
      }

      if (res.status !== 200) {
        if (attempt === 0) {
          await new Promise(r => setTimeout(r, 250));
          continue;
        }
        return null;
      }

      const json = JSON.parse(res.buffer.toString('utf8'));
      const emp = json?.data;
      if (!emp) {
        return null;
      }

      const rawPhoto = emp.image_path || '';
      const profile = {
        epf: emp.epf_no || epf,
        fullName: emp.full_name || emp.name_with_init || emp.calling_name || '',
        nameWithInit: emp.name_with_init || '',
        callingName: emp.calling_name || '',
        department: emp.department?.name || '',
        branch: emp.branch?.name || '',
        designation: emp.designation?.name || '',
        photoUrl: rawPhoto ? `/api/ehrm/photo?url=${encodeURIComponent(rawPhoto)}` : ''
      };

      employeeCache.set(epf, { value: profile, fetchedAt: Date.now() });
      return profile;
    } catch (err) {
      if (attempt === 0) {
        await new Promise(r => setTimeout(r, 250));
        continue;
      }
      console.error(`eHRM lookup failed for EPF ${epf}:`, err.message);
      return null;
    }
  }
  return null;
}

export async function fetchEhrmPhoto(photoUrl) {
  if (!photoUrl || typeof photoUrl !== 'string') return null;
  let parsed;
  try {
    parsed = new URL(photoUrl);
  } catch {
    return null;
  }
  const allowedHosts = new Set(['eleave.cilanka.com', 'ehrm.cilanka.com']);
  if (!allowedHosts.has(parsed.hostname.toLowerCase())) {
    return null;
  }

  const res = await httpsRequest(photoUrl);
  if (res.status !== 200) return null;
  return {
    contentType: res.headers['content-type'] || 'image/jpeg',
    buffer: res.buffer
  };
}
