import { getCourseBySlug } from "@/app/data/course/get-course-by-slug";
import { getNextLesson } from "@/app/data/course/get-next-lesson";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { BookOpen, Lock } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { DivisionBadge } from "@/components/general/DivisionBadge";
import { RichTextRenderer } from "@/components/general/RichTextRenderer";
import { Division } from "@/lib/generated/prisma/enums";
import { requireSession } from "@/app/data/auth/require-session";
import { checkUserEnrollment } from "@/app/data/user/check-enrollment";
import { EnrollmentAction } from "./_components/EnrollmentAction";
import { constructUrl } from "@/hooks/use-construct-url";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";

export default async function CourseDetailPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = await params;
	const course = await getCourseBySlug(slug);

	if (!course) return notFound();

	const { user } = await requireSession();
	const enrollment = await checkUserEnrollment(user.id, course.id);

	const totalLessons = course.chapters.reduce(
		(acc, chapter) => acc + chapter.lessons.length,
		0,
	);

	let continueLessonId: string | undefined;
	if (enrollment) {
		continueLessonId = await getNextLesson(course.id, user.id);
	} else {
		const firstChapter = course.chapters[0];
		const firstLesson = firstChapter?.lessons[0];
		continueLessonId = firstLesson?.id;
	}

	return (
		<div className="container mx-auto py-10 px-4 md:px-8 max-w-6xl">
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
				{/* Kolom Kiri: Detail Konten */}
				<div className="lg:col-span-2 space-y-8">
					<div>
						<h1 className="text-3xl font-bold tracking-tight mb-4">
							{course.title}
						</h1>
						<div className="text-lg text-muted-foreground leading-relaxed">
							<RichTextRenderer content={course.description} />
						</div>
					</div>

					<Separator />

					<div className="space-y-4">
						<h2 className="text-xl font-semibold flex items-center gap-2">
							<BookOpen className="w-5 h-5 text-primary" />
							Lessons
						</h2>
						<div className="space-y-2">
							<Accordion type="multiple" className="w-full">
								{course.chapters.map((chapter) => (
									<AccordionItem value={chapter.id} key={chapter.id}>
										<AccordionTrigger className="text-base font-medium">
											{chapter.title}
										</AccordionTrigger>
										<AccordionContent>
											<ul className="space-y-2">
												{chapter.lessons.map((lesson) => (
													<li
														key={lesson.id}
														className="flex items-center gap-2 text-sm text-muted-foreground"
													>
														<Lock className="w-3 h-3" />
														{lesson.title}
													</li>
												))}
											</ul>
										</AccordionContent>
									</AccordionItem>
								))}
							</Accordion>
						</div>
					</div>
				</div>

				{/* Kolom Kanan: Sticky Sidebar/Enroll Card */}
				<div className="lg:col-span-1">
					<Card className="sticky top-24 overflow-hidden border-2 border-primary/10 shadow-lg">
						<div className="relative w-full aspect-video">
							<Image
								src={`/api/s3/file/${course.fileKey.split("/").map(encodeURIComponent).join("/")}`}
								// Dev Playground: Resolusi URL dinamis untuk MinIO lokal / S3
								src={constructUrl(course.fileKey)}
								// Production:
								// src={`https://${process.env.NEXT_PUBLIC_S3_BUCKET_NAME_IMAGES}.t3.storage.dev/${course.fileKey}`}
								alt={course.title}
								fill
								className="object-cover"
							/>
						</div>
						<CardHeader>
							<div className="mb-2">
								<DivisionBadge division={course.division as Division} />
							</div>
							<CardTitle>{course.title}</CardTitle>
							<CardDescription>{course.smallDescription}</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="flex items-center justify-between text-sm">
								<span className="text-muted-foreground">Total Lessons</span>
								<span className="font-semibold">{totalLessons} Lessons</span>
							</div>
							<Separator />

							{/* Komponen EnrollmentAction menangani logika:
                  - Jika isEnrolled=true -> Tampilkan "Lanjutkan Belajar"
                  - Jika isEnrolled=false -> Tampilkan "Mulai Belajar Sekarang" (Action Enroll)
              */}
							<EnrollmentAction
								courseId={course.id}
								courseSlug={course.slug}
								isEnrolled={!!enrollment}
								continueLessonId={continueLessonId}
							/>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}
