import { ObjectId, Collection, WithId } from "mongodb";
import { getMongoDb } from "@/lib/mongodb";

export interface ReviewDocument {
  _id?: ObjectId;
  bookingId: ObjectId;
  token: string;           // UUID inviato al cliente via link
  tokenExpiresAt: Date;    // scade dopo 30 giorni
  tokenUsed: boolean;      // true dopo che il cliente ha inviato
  // Dati compilati dal cliente
  stars: number;           // 1–5
  text: string;
  vehicle: string;         // es. "Fiat 500 2019"
  // Dati copiati dalla prenotazione
  client: string;
  service: string;
  // Stato moderazione
  status: "pending" | "approved" | "rejected";
  createdAt: Date;
  approvedAt?: Date;
}

export interface ReviewResponse {
  id: string;
  stars: number;
  text: string;
  vehicle: string;
  client: string;
  service: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export function reviewToResponse(doc: WithId<ReviewDocument>): ReviewResponse {
  return {
    id: doc._id.toHexString(),
    stars: doc.stars,
    text: doc.text,
    vehicle: doc.vehicle,
    client: doc.client,
    service: doc.service,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function getReviewsCollection(): Promise<Collection<ReviewDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<ReviewDocument>("reviews");

  // Indici per performance e sicurezza
  await collection.createIndex({ token: 1 }, { unique: true });
  await collection.createIndex({ bookingId: 1 }, { unique: true }); // 1 recensione per prenotazione
  await collection.createIndex({ status: 1 });
  await collection.createIndex({ tokenExpiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL su token
  await collection.createIndex({ createdAt: -1 });

  return collection;
}
