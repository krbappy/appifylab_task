import { connectDB, disconnectDB } from '../src/config/db';
import { recomputeCounters } from '../src/services/recompute.service';

async function main(): Promise<void> {
  await connectDB();
  const result = await recomputeCounters();
  console.log(`Reconciled counters on ${result.posts} posts and ${result.comments} comments.`);
  await disconnectDB();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
