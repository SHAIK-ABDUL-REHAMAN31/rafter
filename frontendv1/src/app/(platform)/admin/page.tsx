"use client";

import { useEffect, useState } from "react";
import { rafterApi } from "@/lib/api";
import { StatePanel } from "@/components/ui/state-panel";
import { ListSkeletonRows } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

interface ReportItem {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  status: string;
  createdAt: string;
  reporter?: { username: string; displayName: string };
}

interface AuditItem {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  createdAt: string;
}

export default function AdminModerationPage() {
  const { showToast } = useToast();
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"reports" | "audit">("reports");
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [audits, setAudits] = useState<AuditItem[]>([]);

  useEffect(() => {
    let active = true;
    rafterApi.profiles
      .getMe()
      .then(async (meRes) => {
        if (!active) return;
        const userRole = meRes.data.role;
        setRole(userRole);
        if (userRole === "ADMIN" || userRole === "MODERATOR") {
          const [repRes, audRes] = await Promise.allSettled([
            rafterApi.moderation.admin.listReports({ limit: 30 }),
            rafterApi.moderation.admin.listAuditEvents({ limit: 30 }),
          ]);
          if (!active) return;
          if (repRes.status === "fulfilled") setReports(repRes.value.data);
          if (audRes.status === "fulfilled") setAudits(audRes.value.data);
        }
      })
      .catch(() => {
        if (active) setRole("USER");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateStatus = async (
    reportId: string,
    status: "REVIEWING" | "RESOLVED" | "DISMISSED",
  ) => {
    try {
      await rafterApi.moderation.admin.updateReport(reportId, status);
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status } : r)),
      );
      showToast(`Report marked ${status}`, "success");
    } catch {
      showToast("Could not update report", "error");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6">
        <ListSkeletonRows count={4} />
      </div>
    );
  }

  if (role !== "ADMIN" && role !== "MODERATOR") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <StatePanel
          title="Moderator access required"
          description="Only Rafter admins and moderators can view reports and audit logs."
          actionLabel="Back to Home"
          actionHref="/home"
          tone="error"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 py-6">
      <div className="border-b border-[#E5E9E6] pb-4">
        <h1 className="text-[24px] font-semibold text-[#171A18]">Moderation Console</h1>
        <p className="mt-1 text-[13px] text-[#58605A]">
          Review user reports and inspect security audit events.
        </p>
        <div className="mt-4 flex gap-1.5">
          {(["reports", "audit"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`h-8 rounded-none border px-4 text-[13px] capitalize ${
                tab === item
                  ? "border-[#171A18] bg-[#171A18] text-white"
                  : "border-[#DCE2DE] bg-white text-[#58605A]"
              }`}
            >
              {item === "reports" ? `Reports (${reports.length})` : `Audit log (${audits.length})`}
            </button>
          ))}
        </div>
      </div>

      {tab === "reports" ? (
        reports.length === 0 ? (
          <StatePanel title="No reports in queue" />
        ) : (
          <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
            {reports.map((report) => (
              <div key={report.id} className="p-4 flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] uppercase tracking-wide text-[#58605A]">
                    {report.targetType} · {report.status}
                  </p>
                  <p className="mt-1 text-[14px] text-[#171A18] break-words">{report.reason}</p>
                  <p className="mt-1 text-[12px] text-[#747C76]">
                    {new Date(report.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleUpdateStatus(report.id, "REVIEWING")}
                    className="rounded-none border border-[#DCE2DE] px-2.5 py-1 text-[12px] hover:bg-[#F7F8F7]"
                  >
                    Review
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUpdateStatus(report.id, "RESOLVED")}
                    className="rounded-none bg-[#B7F34A] px-2.5 py-1 text-[12px] text-[#141715]"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUpdateStatus(report.id, "DISMISSED")}
                    className="rounded-none border border-[#DCE2DE] px-2.5 py-1 text-[12px] text-[#58605A]"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : audits.length === 0 ? (
        <StatePanel title="No audit events recorded" />
      ) : (
        <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
          {audits.map((event) => (
            <div key={event.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-[13px]">
              <span className="font-semibold text-[#171A18]">{event.action}</span>
              <span className="text-[#58605A]">{event.targetType}</span>
              <span className="text-[12px] text-[#747C76] tabular-nums">
                {new Date(event.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
