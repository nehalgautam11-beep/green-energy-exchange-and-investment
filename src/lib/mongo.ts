import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function getMongoUri() {
  return process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
}

function getMongoDbName() {
  return process.env.MONGODB_DB ?? "green_energy_exchange";
}

function stringifyArg(value: unknown) {
  return JSON.stringify(value);
}

async function runMongoEval(script: string) {
  const dbName = getMongoDbName();
  const wrapper = `const __db = db.getSiblingDB(${stringifyArg(dbName)});\n${script}`;

  const { stdout, stderr } = await execFileAsync("mongosh", [getMongoUri(), "--quiet", "--eval", wrapper], {
    maxBuffer: 5 * 1024 * 1024,
  });

  const lines = stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const markerLine = [...lines].reverse().find((line) => line.startsWith("__RESULT__"));
  if (!markerLine) {
    throw new Error(`Unexpected mongosh output.\nSTDOUT:\n${stdout || "<empty>"}\nSTDERR:\n${stderr || "<empty>"}`);
  }

  const json = markerLine.slice("__RESULT__".length);
  return JSON.parse(json);
}

export async function mongoFind<T>(
  collection: string,
  filter: Record<string, unknown> = {},
  options: {
    projection?: Record<string, 0 | 1>;
    sort?: Record<string, 1 | -1>;
    limit?: number;
  } = {}
) {
  const projection = options.projection ?? { _id: 0 };
  const sort = options.sort ?? {};
  const limit = options.limit ?? 0;

  const result = await runMongoEval(`
    const docs = __db.getCollection(${stringifyArg(collection)})
      .find(${stringifyArg(filter)}, ${stringifyArg(projection)})
      .sort(${stringifyArg(sort)})
      .limit(${stringifyArg(limit)})
      .toArray();
    print("__RESULT__" + JSON.stringify(docs));
  `);

  return result as T[];
}

export async function mongoFindOne<T>(
  collection: string,
  filter: Record<string, unknown> = {},
  projection: Record<string, 0 | 1> = { _id: 0 }
) {
  const result = await runMongoEval(`
    const doc = __db.getCollection(${stringifyArg(collection)})
      .findOne(${stringifyArg(filter)}, { projection: ${stringifyArg(projection)} });
    print("__RESULT__" + JSON.stringify(doc));
  `);

  return (result ?? null) as T | null;
}

export async function mongoInsertOne<T extends Record<string, unknown>>(collection: string, doc: T) {
  return runMongoEval(`
    const res = __db.getCollection(${stringifyArg(collection)}).insertOne(${stringifyArg(doc)});
    print("__RESULT__" + JSON.stringify({ acknowledged: res.acknowledged, insertedId: String(res.insertedId) }));
  `);
}

export async function mongoUpdateOne(
  collection: string,
  filter: Record<string, unknown>,
  update: Record<string, unknown>,
  options: { upsert?: boolean } = {}
) {
  const upsert = Boolean(options.upsert);
  return runMongoEval(`
    const res = __db.getCollection(${stringifyArg(collection)})
      .updateOne(${stringifyArg(filter)}, ${stringifyArg(update)}, { upsert: ${stringifyArg(upsert)} });
    print("__RESULT__" + JSON.stringify({
      acknowledged: res.acknowledged,
      matchedCount: res.matchedCount,
      modifiedCount: res.modifiedCount,
      upsertedId: res.upsertedId ? String(res.upsertedId) : null
    }));
  `);
}
