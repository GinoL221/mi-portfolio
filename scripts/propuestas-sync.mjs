import { localSource, syncFrom, targetRoot, withClonedSource } from "./proposals-source.mjs";

const root = targetRoot();
try {
  const source = localSource();
  if (source) {
    const synced = syncFrom(source, root);
    console.log(`propuestas: ${synced.length} propuesta(s) sincronizadas desde ${source}`);
  } else if (process.env.PROPOSALS_REPO_TOKEN) {
    const synced = withClonedSource(process.env, (clone) => syncFrom(clone, root));
    console.log(`propuestas: ${synced.length} propuesta(s) sincronizadas desde el repo privado`);
  } else {
    console.error("propuestas: sin fuente (PROPOSALS_SOURCE, ../portfolio-propuestas o PROPOSALS_REPO_TOKEN); se usa solo la propuesta de ejemplo.");
  }
} catch (error) {
  console.error(`propuestas: ${error.message}`);
  process.exit(1);
}
