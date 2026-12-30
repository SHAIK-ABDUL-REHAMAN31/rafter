"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { rafterApi, type JobDto } from "@/lib/api";
import { DEMO_JOBS } from "@/lib/mock-data/rafter-data";
import { useS3Upload } from "@/hooks/data/use-s3-upload";
import { useRafterDemo } from "@/providers/rafter-demo-provider";
import { useToast } from "@/components/ui/toast";
import { StatePanel } from "@/components/ui/state-panel";
import { ListSkeletonRows } from "@/components/ui/skeleton";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const { appliedJobIds, applyToJob, savedIds, toggleSaved } = useRafterDemo();
  const { showToast } = useToast();
  const resumeUpload = useS3Upload("RESUME");

  const [remoteJob, setRemoteJob] = useState<JobDto | null>(null);
  const [loading, setLoading] = useState(UUID_REGEX.test(jobId));
  const [applyOpen, setApplyOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeKey, setResumeKey] = useState<string | null>(null);
  const [resumeName, setResumeName] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const mockJob = DEMO_JOBS.find((item) => item.id === jobId) ?? null;

  useEffect(() => {
    if (!UUID_REGEX.test(jobId)) return;
    let active = true;
    rafterApi.jobs
      .getById(jobId)
      .then((res) => {
        if (active) setRemoteJob(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [jobId]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <ListSkeletonRows count={3} />
      </div>
    );
  }

  const job = remoteJob
    ? {
        id: remoteJob.id,
        title: remoteJob.title,
        company: remoteJob.company.name,
        location: remoteJob.location,
        type: remoteJob.employmentType.replace("_", " "),
        workplace: remoteJob.workplaceType,
        salary:
          remoteJob.salaryMin && remoteJob.salaryMax
            ? `${remoteJob.currency ?? ""} ${remoteJob.salaryMin} - ${remoteJob.salaryMax}`.trim()
            : "Not disclosed",
        description: remoteJob.description,
        isRemoteApi: true,
      }
    : mockJob
      ? {
          id: mockJob.id,
          title: mockJob.title,
          company: mockJob.company,
          location: mockJob.location,
          type: mockJob.employmentType,
          workplace: mockJob.workMode,
          salary: mockJob.salary,
          description: mockJob.description,
          isRemoteApi: false,
        }
      : null;

  if (!job) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <StatePanel
          title="Job not found"
          description="This role may have been closed or removed."
          actionLabel="Back to Jobs"
          actionHref="/jobs"
        />
      </div>
    );
  }

  const applied = appliedJobIds.includes(job.id);
  const saved = savedIds.includes(job.id);

  const handleResumeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await resumeUpload.upload(file);
      setResumeKey(uploaded.s3Key);
      setResumeName(file.name);
      showToast("Resume uploaded", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Resume upload failed", "error");
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (job.isRemoteApi) {
        await rafterApi.jobs.apply(job.id, {
          resumeKey,
          coverLetter: coverLetter.trim() || null,
        });
      }
      applyToJob(job.id);
      setApplyOpen(false);
      showToast("Application submitted", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not submit application", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <Link
        href="/jobs"
        className="text-[13px] text-[#58605A] underline-offset-2 hover:text-[#171A18] hover:underline"
      >
        ← Back to Jobs
      </Link>

      <article className="mt-4 rounded-none border border-[#E5E9E6] bg-white">
        <div className="border-b border-[#E5E9E6] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[13px] text-[#58605A]">{job.company}</p>
              <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#171A18]">
                {job.title}
              </h1>
              <div className="mt-2 flex flex-wrap gap-2 text-[12px] text-[#58605A]">
                <span className="border border-[#E5E9E6] bg-[#F7F8F7] px-2.5 py-1">
                  {job.location}
                </span>
                <span className="border border-[#E5E9E6] bg-[#F7F8F7] px-2.5 py-1">
                  {job.type}
                </span>
                <span className="border border-[#E5E9E6] bg-[#F7F8F7] px-2.5 py-1">
                  {job.workplace}
                </span>
                <span className="border border-[#DCEFB4] bg-[#F0FBD9] px-2.5 py-1 text-[#171A18] tabular-nums">
                  {job.salary}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSaved(job.id)}
                className="rounded-none border border-[#DCE2DE] bg-white px-4 py-2 text-[13px] text-[#171A18] transition-colors duration-150 hover:bg-[#F7F8F7]"
              >
                {saved ? "Saved" : "Save"}
              </button>
              <button
                type="button"
                disabled={applied}
                onClick={() => setApplyOpen(true)}
                className="rounded-none bg-[#B7F34A] px-5 py-2 text-[13px] text-[#141715] transition-colors duration-150 hover:bg-[#A5E83A] disabled:bg-[#EEF1EF] disabled:text-[#58605A]"
              >
                {applied ? "Applied" : "Apply now"}
              </button>
            </div>
          </div>
        </div>

        <div className="p-5">
          <h2 className="text-[14px] font-semibold text-[#171A18]">
            About the role
          </h2>
          <p className="mt-2 whitespace-pre-line break-words text-[14px] leading-relaxed text-[#171A18]">
            {job.description}
          </p>
        </div>
      </article>

      {applyOpen ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#141715]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
        >
          <form
            onSubmit={handleApply}
            className="w-full max-w-[480px] rounded-none border border-[#DCE2DE] bg-white p-5 space-y-4"
          >
            <div>
              <h2 id="apply-modal-title" className="text-[18px] font-semibold text-[#171A18]">
                Apply to {job.title}
              </h2>
              <p className="mt-0.5 text-[13px] text-[#58605A]">{job.company}</p>
            </div>

            <div>
              <label htmlFor="resume-file" className="block text-[13px] text-[#171A18]">
                Resume (PDF, DOC, DOCX)
              </label>
              <input
                id="resume-file"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleResumeSelect}
                className="mt-1.5 block w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-3 py-2 text-[13px]"
              />
              {resumeUpload.uploading ? (
                <div className="mt-2 h-1.5 w-full bg-[#EEF1EF]">
                  <div
                    className="h-full bg-[#B7F34A] transition-[width] duration-150"
                    style={{ width: `${resumeUpload.progress}%` }}
                  />
                </div>
              ) : null}
              {resumeName ? (
                <p className="mt-1 text-[12px] text-[#279A54]">Uploaded: {resumeName}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="cover-letter" className="block text-[13px] text-[#171A18]">
                Short note / cover letter (optional)
              </label>
              <textarea
                id="cover-letter"
                rows={4}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Share a quick note about relevant work you've shipped."
                className="mt-1.5 w-full rounded-none border border-[#DCE2DE] bg-white px-3 py-2 text-[14px] text-[#171A18]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                className="rounded-none border border-[#DCE2DE] px-4 py-2 text-[13px] text-[#171A18]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || resumeUpload.uploading}
                className="rounded-none bg-[#B7F34A] px-5 py-2 text-[13px] text-[#141715] hover:bg-[#A5E83A] disabled:bg-[#EEF1EF] disabled:text-[#58605A]"
              >
                {submitting ? "Submitting…" : "Submit application"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
