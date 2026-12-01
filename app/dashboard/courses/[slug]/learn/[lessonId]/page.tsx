import prisma from "@/lib/db";
import { redirect } from "next/navigation";
import { LessonMainWrapper } from "./_components/LessonMainWrapper";
import { requireSession } from "@/app/data/auth/require-session";
import { AuthUser } from "@/lib/access-control";

type Params = Promise<{
  lessonId: string;
  slug: string;
}>;

export default async function LessonPage({ params }: { params: Params }) {
  const { lessonId, slug } = await params;
	const session = await requireSession();
  const user = session.user as AuthUser 

  const lesson = await prisma.lesson.findUnique({
    where: {
      id: lessonId,
    },
    select: {
      id: true,
      title: true,
      description: true,
      chapterId: true,
      chapter: {
        select: {
          courseId: true,
          course: {
            select: {
              title: true,
              slug: true,
            },
          },
        },
      },
    },
  });

  if (!lesson) {
    return redirect("/dashboard");
  }

  if (lesson.chapter.course.slug !== slug) {
    return redirect(
      `/dashboard/courses/${lesson.chapter.course.slug}/learn/${lessonId}`,
    );
  }

  const allCourseLessons = await prisma.lesson.findMany({
    where: {
      chapter: { courseId: lesson.chapter.courseId },
    },
    orderBy: [{ chapter: { position: "asc" } }, { position: "asc" }],
    select: {
      id: true,
      lessonProgress: {
        where: { userId: user.id },
        select: { completed: true },
      },
    },
  });
  const currentIndex = allCourseLessons.findIndex((l) => l.id === lesson.id);
  let isLocked = false;
  if (currentIndex > 0) {
    const previousLesson = allCourseLessons[currentIndex - 1];
    const isPreviousCompleted =
      previousLesson?.lessonProgress[0]?.completed ?? false;
    isLocked = !isPreviousCompleted;
  }
  if (isLocked) {
    return redirect(`/dashboard/courses/${slug}`);
  }

  return (
    <LessonMainWrapper
      lessonId={lesson.id}
      courseId={lesson.chapter.courseId}
      lessonTitle={lesson.title}
      lessonContent={lesson.description || ""}
      courseTitle={lesson.chapter.course.title}
    />
  );
}
