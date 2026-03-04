type MongoClientType = {
  db: (name: string) => {
    collection: (name: string) => {
      find: (filter?: Record<string, unknown>, opts?: { projection?: Record<string, 0 | 1> }) => {
        sort: (sort: Record<string, 1 | -1>) => {
          limit: (n: number) => {
            toArray: () => Promise<unknown[]>;
          };
        };
      };
      findOne: (
        filter?: Record<string, unknown>,
        opts?: { projection?: Record<string, 0 | 1> }
      ) => Promise<unknown | null>;
      insertOne: (doc: Record<string, unknown>) => Promise<{ acknowledged: boolean; insertedId: unknown }>;
      updateOne: (
        filter: Record<string, unknown>,
        update: Record<string, unknown>,
        opts?: { upsert?: boolean }
      ) => Promise<{ acknowledged: boolean; matchedCount: number; modifiedCount: number; upsertedId?: unknown }>;
    };
  };
  connect: () => Promise<MongoClientType>;
};

let clientPromise: Promise<MongoClientType> | null = null;
let ObjectIdCtor: { new (id: string): unknown } | null = null;

function getMongoUri() {
  return process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
}

function getMongoDbName() {
  return process.env.MONGODB_DB ?? "green_energy_exchange";
}

async function loadMongo() {
  // Dynamic import keeps this file loadable even before dependency install.
  const mod = (await (new Function("m", "return import(m)"))("mongodb")) as {
    MongoClient: new (uri: string) => MongoClientType;
    ObjectId: { new (id: string): unknown };
  };
  ObjectIdCtor = mod.ObjectId;
  return mod;
}

async function getClient() {
  if (!clientPromise) {
    clientPromise = (async () => {
      const { MongoClient } = await loadMongo();
      const client = new MongoClient(getMongoUri());
      return client.connect();
    })();
  }
  return clientPromise;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toMongoValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toMongoValue);
  if (!isPlainObject(value)) return value;

  if ("$oid" in value && typeof value.$oid === "string" && ObjectIdCtor) {
    try {
      return new ObjectIdCtor(value.$oid);
    } catch {
      return value.$oid;
    }
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) out[k] = toMongoValue(v);
  return out;
}

function fromMongoValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(fromMongoValue);
  if (!isPlainObject(value)) return value;

  const asAny = value as { _bsontype?: string; toHexString?: () => string; toString?: () => string };
  if (asAny._bsontype === "ObjectId") {
    const oid = asAny.toHexString ? asAny.toHexString() : asAny.toString?.() ?? "";
    return { $oid: oid };
  }

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) out[k] = fromMongoValue(v);
  return out;
}

async function getCollection(name: string) {
  const client = await getClient();
  return client.db(getMongoDbName()).collection(name);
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

  const coll = await getCollection(collection);
  const docs = await coll
    .find(toMongoValue(filter) as Record<string, unknown>, { projection })
    .sort(sort)
    .limit(limit)
    .toArray();

  return docs.map((d) => fromMongoValue(d)) as T[];
}

export async function mongoFindOne<T>(
  collection: string,
  filter: Record<string, unknown> = {},
  projection: Record<string, 0 | 1> = { _id: 0 }
) {
  const coll = await getCollection(collection);
  const doc = await coll.findOne(toMongoValue(filter) as Record<string, unknown>, { projection });
  return (doc ? (fromMongoValue(doc) as T) : null);
}

export async function mongoInsertOne<T extends Record<string, unknown>>(collection: string, doc: T) {
  const coll = await getCollection(collection);
  const res = await coll.insertOne(toMongoValue(doc) as Record<string, unknown>);
  return {
    acknowledged: res.acknowledged,
    insertedId: String(fromMongoValue(res.insertedId)),
  };
}

export async function mongoUpdateOne(
  collection: string,
  filter: Record<string, unknown>,
  update: Record<string, unknown>,
  options: { upsert?: boolean } = {}
) {
  const coll = await getCollection(collection);
  const res = await coll.updateOne(
    toMongoValue(filter) as Record<string, unknown>,
    toMongoValue(update) as Record<string, unknown>,
    { upsert: Boolean(options.upsert) }
  );
  return {
    acknowledged: res.acknowledged,
    matchedCount: res.matchedCount,
    modifiedCount: res.modifiedCount,
    upsertedId: res.upsertedId ? String(fromMongoValue(res.upsertedId)) : null,
  };
}

