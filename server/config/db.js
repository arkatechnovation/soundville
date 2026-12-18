import mongoose from "mongoose";

let isConnected = false;

export async function connectDb(uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/soundville") {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
  isConnected = true;
  mongoose.connection.on("disconnected", () => {
    isConnected = false;
  });
  return mongoose.connection;
}

export function getDbStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return {
    connected: mongoose.connection.readyState === 1,
    state: states[mongoose.connection.readyState] || "unknown",
    name: mongoose.connection.name || "soundville",
  };
}
