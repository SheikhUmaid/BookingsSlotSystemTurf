import "dotenv/config";
import mongoose from "mongoose";

async function wipeAllData() {
    if (!process.env.DATABASE_URL) {
        console.error("DATABASE_URL is not set in environment.");
        process.exitCode = 1;
        return;
    }

    try {
        await mongoose.connect(process.env.DATABASE_URL);
        const db = mongoose.connection.db;
        const collections = await db.listCollections().toArray();

        let totalDeleted = 0;
        for (const { name } of collections) {
            if (name.startsWith("system.")) continue;
            const result = await db.collection(name).deleteMany({});
            totalDeleted += result.deletedCount ?? 0;
            console.log(`Wiped ${name}: ${result.deletedCount ?? 0} documents removed`);
        }

        console.log(`Database wipe complete. Total documents removed: ${totalDeleted}`);
    } catch (error) {
        console.error("Error wiping database:", error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

await wipeAllData();
