import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { enviarCorreoInformeIa } from '../server/servicios/correoServicio.js';

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= process.argv.length) return undefined;
  return process.argv[idx + 1];
}

async function main() {
  const title = getArg('--title') || 'Informe Generado por IA — CRUDA';
  const summary = getArg('--summary');
  const agentName = getArg('--agent') || 'Asistente Empresarial IA';
  const category = getArg('--category') || 'Informe Ejecutivo IA';
  const filePath = getArg('--file');
  const inlineBody = getArg('--body');
  const recipientsArg = getArg('--to');

  let markdownBody = inlineBody || '';
  if (filePath) {
    const resolved = path.resolve(process.cwd(), filePath);
    if (!fs.existsSync(resolved)) {
      console.error(`Error: no se encontró el archivo ${resolved}`);
      process.exit(1);
    }
    markdownBody = fs.readFileSync(resolved, 'utf-8');
  }

  if (!markdownBody.trim()) {
    console.error(
      'Uso: npx tsx scripts/send-ai-report.ts --title "Título" --file ruta/informe.md [--summary "Resumen"] [--agent "Nombre"]'
    );
    process.exit(1);
  }

  const recipients = recipientsArg
    ? recipientsArg.split(',').map((s) => s.trim()).filter(Boolean)
    : undefined;

  const result = await enviarCorreoInformeIa({
    title,
    markdownBody,
    summary,
    agentName,
    category,
    recipients,
  });

  console.log(JSON.stringify(result));
  process.exit(result.sent ? 0 : 1);
}

main();
