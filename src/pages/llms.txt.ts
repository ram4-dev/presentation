import { resumen } from '../data/llms';

export const GET = () => new Response(resumen(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
