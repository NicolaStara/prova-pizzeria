import { MongoClient, Db } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI || "";

if (!MONGODB_URI && process.env.NODE_ENV === "production") {
  throw new Error("MONGODB_URI non è definito nelle variabili d'ambiente");
}

let client: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;

function getClientPromise(): Promise<MongoClient> {
  if (!MONGODB_URI) {
    // Development fallback: return a rejected promise with helpful message
    return Promise.reject(
      new Error("MONGODB_URI mancante. Aggiungilo a .env.local")
    );
  }

  if (clientPromise) return clientPromise;

  if (process.env.NODE_ENV === "development") {
    // In sviluppo, usa una variabile globale per preservare la connessione
    // attraverso gli HMR reloads di Next.js
    const globalWithMongo = global as typeof globalThis & {
      _mongoClientPromise?: Promise<MongoClient>;
    };
    if (!globalWithMongo._mongoClientPromise) {
      client = new MongoClient(MONGODB_URI);
      globalWithMongo._mongoClientPromise = client.connect();
    }
    clientPromise = globalWithMongo._mongoClientPromise;
  } else {
    client = new MongoClient(MONGODB_URI);
    clientPromise = client.connect();
  }

  return clientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const mongoClient = await getClientPromise();
  return mongoClient.db();
}

export default getClientPromise;
