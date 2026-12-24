import { ObjectId, Collection, WithId } from "mongodb";
import { getMongoDb } from "@/lib/mongodb";

export interface BookingDocument {
  _id?: ObjectId;
  date: string;
  time: string;
  service: string;
  client: string;
  phone: string;
  email?: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  createdAt: Date;
  notes?: string;
}

export interface BookingResponse {
  id: string;
  date: string;
  time: string;
  service: string;
  client: string;
  phone: string;
  email?: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  createdAt: string;
  notes?: string;
}

export function docToResponse(doc: WithId<BookingDocument>): BookingResponse {
  return {
    id: doc._id.toHexString(),
    date: doc.date,
    time: doc.time,
    service: doc.service,
    client: doc.client,
    phone: doc.phone,
    email: doc.email,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    notes: doc.notes,
  };
}

export async function getBookingsCollection(): Promise<
  Collection<BookingDocument>
> {
  const db = await getMongoDb();
  const collection = db.collection<BookingDocument>("bookings");

  // Assicura gli indici
  await collection.createIndex({ date: 1, time: 1 });
  await collection.createIndex({ status: 1 });
  await collection.createIndex({ createdAt: -1 });
  await collection.createIndex({ service: 1, status: 1 });

  return collection;
}
