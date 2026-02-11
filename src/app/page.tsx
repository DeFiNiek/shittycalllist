"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, type CallStatus, type Company } from "@/lib/supabase";

const PAGE_SIZE = 20;

const STATUSES: { key: CallStatus | "all" | "not_called"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "not_called", label: "Not Called" },
  { key: "exists", label: "Exists" },
  { key: "doesnt_exist", label: "Doesn't Exist" },
  { key: "no_answer", label: "No Answer" },
  { key: "wrong_number", label: "Wrong Number" },
  { key: "has_website", label: "Has Website" },
];

const STATUS_BUTTONS: { key: CallStatus; label: string; color: string }[] = [
  { key: "exists", label: "Exists", color: "bg-green-600 hover:bg-green-700" },
  {
    key: "doesnt_exist",
    label: "Doesn't Exist",
    color: "bg-red-600 hover:bg-red-700",
  },
  {
    key: "no_answer",
    label: "No Answer",
    color: "bg-yellow-600 hover:bg-yellow-700",
  },
  {
    key: "wrong_number",
    label: "Wrong Number",
    color: "bg-orange-600 hover:bg-orange-700",
  },
  {
    key: "has_website",
    label: "Has Website",
    color: "bg-blue-600 hover:bg-blue-700",
  },
];

export default function Home() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [filter, setFilter] = useState<CallStatus | "all" | "not_called">(
    "not_called"
  );
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [calledCount, setCalledCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const fetchStats = useCallback(async () => {
    const { count: total } = await getSupabase()
      .from("companies")
      .select("*", { count: "exact", head: true })
      .eq("has_web_presence", false);

    const { count: called } = await getSupabase()
      .from("companies")
      .select("*", { count: "exact", head: true })
      .eq("has_web_presence", false)
      .not("call_status", "is", null);

    setTotalCount(total ?? 0);
    setCalledCount(called ?? 0);
  }, []);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = getSupabase()
      .from("companies")
      .select("*")
      .eq("has_web_presence", false)
      .order("naam", { ascending: true })
      .range(from, to);

    if (filter === "not_called") {
      query = query.is("call_status", null);
    } else if (filter !== "all") {
      query = query.eq("call_status", filter);
    }

    const { data } = await query;
    setCompanies(data ?? []);

    // Initialize notes state from fetched data
    const notesMap: Record<string, string> = {};
    for (const c of data ?? []) {
      notesMap[c.kvk_nummer] = c.call_notes ?? "";
    }
    setNotes(notesMap);
    setLoading(false);
  }, [page, filter]);

  useEffect(() => {
    fetchStats();
    fetchCompanies();
  }, [fetchStats, fetchCompanies]);

  const updateStatus = async (kvk: string, status: CallStatus) => {
    await getSupabase()
      .from("companies")
      .update({ call_status: status, called_at: new Date().toISOString() })
      .eq("kvk_nummer", kvk);

    setCompanies((prev) =>
      prev.map((c) =>
        c.kvk_nummer === kvk
          ? { ...c, call_status: status, called_at: new Date().toISOString() }
          : c
      )
    );
    fetchStats();
  };

  const saveNotes = async (kvk: string) => {
    const value = notes[kvk] ?? "";
    await getSupabase()
      .from("companies")
      .update({ call_notes: value })
      .eq("kvk_nummer", kvk);

    setCompanies((prev) =>
      prev.map((c) =>
        c.kvk_nummer === kvk ? { ...c, call_notes: value } : c
      )
    );
  };

  const googleSearchUrl = (naam: string, plaats: string | null) => {
    const q = `${naam} ${plaats ?? ""} telefoon`.trim();
    return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const remaining = totalCount - calledCount;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Call Dashboard</h1>

      {/* Stats bar */}
      <div className="mb-6 flex gap-6 rounded-lg bg-white p-4 shadow-sm">
        <div>
          <span className="text-2xl font-bold">{totalCount}</span>
          <span className="ml-1 text-gray-500">total</span>
        </div>
        <div>
          <span className="text-2xl font-bold text-green-600">
            {calledCount}
          </span>
          <span className="ml-1 text-gray-500">called</span>
        </div>
        <div>
          <span className="text-2xl font-bold text-orange-600">
            {remaining}
          </span>
          <span className="ml-1 text-gray-500">remaining</span>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s.key}
            onClick={() => {
              setFilter(s.key);
              setPage(0);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              filter === s.key
                ? "bg-gray-900 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Company list */}
      {loading ? (
        <div className="py-12 text-center text-gray-400">Loading...</div>
      ) : companies.length === 0 ? (
        <div className="py-12 text-center text-gray-400">
          No companies found.
        </div>
      ) : (
        <div className="space-y-3">
          {companies.map((c) => (
            <div
              key={c.kvk_nummer}
              className="rounded-lg bg-white p-4 shadow-sm"
            >
              <div className="mb-2 flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold">{c.naam}</h2>
                  <p className="text-sm text-gray-500">
                    {[c.straat, c.postcode, c.plaats]
                      .filter(Boolean)
                      .join(", ")}{" "}
                    &middot; KVK {c.kvk_nummer}
                    {c.phone_number && (
                      <>
                        {" "}
                        &middot;{" "}
                        <span className="font-mono">{c.phone_number}</span>
                      </>
                    )}
                  </p>
                </div>
                <a
                  href={googleSearchUrl(c.naam, c.plaats)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded bg-gray-100 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50"
                >
                  Google &rarr;
                </a>
              </div>

              {/* Status buttons */}
              <div className="mb-2 flex flex-wrap gap-2">
                {STATUS_BUTTONS.map((btn) => (
                  <button
                    key={btn.key}
                    onClick={() => updateStatus(c.kvk_nummer, btn.key)}
                    className={`rounded px-3 py-1 text-sm font-medium text-white transition ${
                      c.call_status === btn.key
                        ? `${btn.color} ring-2 ring-offset-1 ring-gray-900`
                        : `${btn.color} opacity-50 hover:opacity-100`
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {/* Notes */}
              <input
                type="text"
                placeholder="Notes..."
                value={notes[c.kvk_nummer] ?? ""}
                onChange={(e) =>
                  setNotes((prev) => ({
                    ...prev,
                    [c.kvk_nummer]: e.target.value,
                  }))
                }
                onBlur={() => saveNotes(c.kvk_nummer)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveNotes(c.kvk_nummer);
                }}
                className="w-full rounded border border-gray-200 px-3 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
              />
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="rounded bg-white px-4 py-2 text-sm font-medium shadow-sm disabled:opacity-30"
          >
            &larr; Prev
          </button>
          <span className="text-sm text-gray-500">
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= totalPages - 1}
            className="rounded bg-white px-4 py-2 text-sm font-medium shadow-sm disabled:opacity-30"
          >
            Next &rarr;
          </button>
        </div>
      )}

      {/* Setup instructions */}
      <div className="mt-12 rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs text-gray-400">
        <p className="mb-1 font-semibold">Supabase RLS setup (run once):</p>
        <pre className="overflow-x-auto">
          {`ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon read" ON companies FOR SELECT TO anon USING (true);
CREATE POLICY "Allow anon update" ON companies FOR UPDATE TO anon USING (true) WITH CHECK (true);`}
        </pre>
      </div>
    </div>
  );
}
