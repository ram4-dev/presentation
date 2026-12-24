import { completo } from '../data/llms';

export const GET = () => new Response(completo(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
