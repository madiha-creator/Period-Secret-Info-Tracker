export async function GET() {
  const serviceBase = process.env.DATA_SCIENCE_URL;
  if (!serviceBase) {
    return Response.json({ error: 'The data-science service binding is not configured.' }, { status: 503 });
  }

  const baseUrl = serviceBase.endsWith('/') ? serviceBase : `${serviceBase}/`;
  let upstream;
  try {
    upstream = await fetch(new URL('benchmark', baseUrl), { cache: 'no-store' });
  } catch (error) {
    console.error('Could not reach the data-science service:', error);
    return Response.json({ error: 'The data-science service is unavailable.' }, { status: 502 });
  }

  if (!upstream.ok) {
    console.error(`The data-science service returned ${upstream.status}.`);
    return Response.json({ error: 'The data-science service could not provide the benchmark.' }, { status: 502 });
  }

  const benchmark = await upstream.json();
  return Response.json(benchmark, { headers: { 'Cache-Control': 'no-store' } });
}
