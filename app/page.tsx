import { db, urls } from "@/db";
import { desc } from "drizzle-orm";
import { AlertTriangle, ArrowRight, Database, RefreshCw, Terminal } from "lucide-react";
import { Dashboard } from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function Home() {
  let initialUrls: (typeof urls.$inferSelect)[] = [];
  let dbError: unknown = null;

  try {
    // Validate database connection and fetch initial URLs
    initialUrls = await db.select().from(urls).orderBy(desc(urls.createdAt));
  } catch (err: unknown) {
    console.error("Database connection or schema query failed:", err);
    dbError = err;
  }

  if (dbError) {
    // Render a high-fidelity setup guide if database is not configured or schema is not pushed
    return (
      <div className="min-h-screen bg-grid-pattern bg-radial-gradient flex items-center justify-center p-6 sm:p-12">
        <div className="max-w-xl w-full glass-panel rounded-3xl p-8 border border-zinc-800/80 neon-glow-purple space-y-6 animate-fade-in-up">
          <div className="flex items-center gap-3 border-b border-zinc-800 pb-5">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-100">Database Connection Required</h1>
              <p className="text-xs text-zinc-500 mt-0.5">Setup Lynx with Neon Postgres & Drizzle ORM</p>
            </div>
          </div>

          <p className="text-sm text-zinc-400 leading-relaxed">
            We were unable to connect to your database or query the <code className="text-neon-cyan bg-zinc-950 px-1 py-0.5 rounded font-mono text-xs">urls</code> table. 
            Follow the steps below to configure your database and create the schema.
          </p>

          <div className="space-y-4 pt-2">
            {/* Step 1 */}
            <div className="flex gap-4">
              <div className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">
                1
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-neon-cyan" /> Configure Connection String
                </h4>
                <p className="text-xs text-zinc-500">
                  Open your <code className="text-zinc-300 font-mono text-[11px] bg-zinc-950 px-1 py-0.5 rounded">.env.local</code> file at the root of the project and paste your connection string:
                </p>
                <div className="bg-zinc-950/80 border border-zinc-900 rounded-lg p-2.5 font-mono text-[10px] text-zinc-400 select-all overflow-x-auto whitespace-nowrap">
                  DATABASE_URL=&quot;postgresql://user:pass@host/db?sslmode=require&quot;
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex gap-4">
              <div className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">
                2
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-neon-purple" /> Push Database Schema
                </h4>
                <p className="text-xs text-zinc-500">
                  Run the schema push command in your terminal to initialize tables inside your Neon Postgres database:
                </p>
                <div className="bg-zinc-950/80 border border-zinc-900 rounded-lg p-2.5 font-mono text-[10px] text-neon-purple select-all flex items-center justify-between">
                  <span>bunx drizzle-kit push</span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-700" />
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex gap-4">
              <div className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">
                3
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-zinc-200 flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-neon-pink" /> Refresh Page
                </h4>
                <p className="text-xs text-zinc-500">
                  Reload this webpage in the browser to start using your shortened URL interface.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.location.reload();
                }
              }}
              className="py-2.5 px-5 rounded-xl border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 text-xs font-semibold text-zinc-300 hover:text-zinc-100 transition-all flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try Reconnecting
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <Dashboard initialUrls={initialUrls} />;
}
