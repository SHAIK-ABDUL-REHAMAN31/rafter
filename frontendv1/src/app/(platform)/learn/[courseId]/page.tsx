"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { rafterApi, type CourseDto } from "@/lib/api";
import { DEMO_COURSES } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";
import { useToast } from "@/components/ui/toast";
import { StatePanel } from "@/components/ui/state-panel";
import { ListSkeletonRows } from "@/components/ui/skeleton";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { enrolledCourseIds, enrollCourse, savedIds, toggleSaved } = useRafterDemo();
  const { showToast } = useToast();

  const [remoteCourse, setRemoteCourse] = useState<CourseDto | null>(null);
  const [loading, setLoading] = useState(UUID_REGEX.test(courseId));

  const mockCourse = DEMO_COURSES.find((item) => item.id === courseId) ?? null;

  useEffect(() => {
    if (!UUID_REGEX.test(courseId)) return;
    let active = true;
    rafterApi.courses
      .getById(courseId)
      .then((res) => {
        if (active) setRemoteCourse(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <ListSkeletonRows count={3} />
      </div>
    );
  }

  const course = remoteCourse
    ? {
        id: remoteCourse.id,
        title: remoteCourse.title,
        description: remoteCourse.description,
        category: remoteCourse.category ?? "General",
        level: remoteCourse.level,
        instructor: "RAFTER Faculty",
        price: "Free",
      }
    : mockCourse
      ? {
          id: mockCourse.id,
          title: mockCourse.title,
          description: mockCourse.description,
          category: mockCourse.category,
          level: mockCourse.duration,
          instructor: mockCourse.provider,
          price: mockCourse.priceLabel,
        }
      : null;

  if (!course) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <StatePanel
          title="Course not found"
          description="This course may have been archived."
          actionLabel="Back to Learn"
          actionHref="/learn"
        />
      </div>
    );
  }

  const enrolled = enrolledCourseIds.includes(course.id);
  const saved = savedIds.includes(course.id);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <Link
        href="/learn"
        className="text-[13px] text-[#58605A] underline-offset-2 hover:text-[#171A18] hover:underline"
      >
        ← Back to Learn
      </Link>

      <article className="mt-4 rounded-none border border-[#E5E9E6] bg-white">
        <div className="border-b border-[#E5E9E6] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] text-[#58605A]">
                {course.category} · {course.level}
              </p>
              <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#171A18]">
                {course.title}
              </h1>
              <p className="mt-1 text-[13px] text-[#58605A]">
                Instructor: {course.instructor} · {course.price}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleSaved(course.id)}
                className="rounded-none border border-[#DCE2DE] px-4 py-2 text-[13px] text-[#171A18]"
              >
                {saved ? "Saved" : "Save"}
              </button>
              <button
                type="button"
                disabled={enrolled}
                onClick={() => {
                  enrollCourse(course.id);
                  showToast("Enrolled in course", "success");
                }}
                className="rounded-none bg-[#B7F34A] px-5 py-2 text-[13px] text-[#141715] hover:bg-[#A5E83A] disabled:bg-[#F0FBD9] disabled:text-[#171A18]"
              >
                {enrolled ? "Enrolled" : "Enroll now"}
              </button>
            </div>
          </div>
        </div>
        <div className="p-5">
          <h2 className="text-[14px] font-semibold text-[#171A18]">Overview</h2>
          <p className="mt-2 whitespace-pre-line break-words text-[14px] leading-relaxed text-[#171A18]">
            {course.description}
          </p>
        </div>
      </article>
    </div>
  );
}
