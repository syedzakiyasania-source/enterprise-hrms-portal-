import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try {
    await requireSession();
    const [badges, recognitions, rewards, surveys] = await Promise.all([
      prisma.badge.findMany(),
      prisma.recognition.findMany({
        include: {
          fromEmployee: { select: { firstName: true, lastName: true } },
          toEmployee: { select: { firstName: true, lastName: true } },
          badge: true,
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.reward.findMany({ where: { active: true } }),
      prisma.survey.findMany({ include: { responses: true } }),
    ]);

    const surveysWithStats = surveys.map((s: any) => {
      const scores = s.responses.map((r: any) => r.npsScore).filter((n: any): n is number => n !== null);
      const total = scores.length;
      let enps: number | null = null;
      if (total >= s.minCohort) {
        const promoters = scores.filter((n: number) => n >= 9).length;
        const detractors = scores.filter((n: number) => n <= 6).length;
        enps = Math.round(((promoters - detractors) / total) * 100);
      }
      return {
        id: s.id,
        title: s.title,
        surveyType: s.surveyType,
        anonymous: s.anonymous,
        minCohort: s.minCohort,
        responseCount: s.responses.length,
        enps,
        questionsJson: s.questionsJson,
      };
    });

    return NextResponse.json({ badges, recognitions, rewards, surveys: surveysWithStats });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireSession();
    if (!session.employeeId) return NextResponse.json({ error: "No employee profile" }, { status: 400 });
    const body = await req.json();

    if (body.kind === "SURVEY_RESPONSE") {
      const resp = await prisma.surveyResponse.create({
        data: {
          surveyId: body.surveyId,
          npsScore: body.npsScore !== undefined ? Number(body.npsScore) : null,
          answersJson: JSON.stringify(body.answers || {}),
        },
      });
      return NextResponse.json({ response: resp }, { status: 201 });
    }

    if (body.kind === "REDEEM") {
      const reward = await prisma.reward.findUnique({ where: { id: body.rewardId } });
      if (!reward) return NextResponse.json({ error: "Reward not found" }, { status: 404 });
      const redemption = await prisma.rewardRedemption.create({
        data: { employeeId: session.employeeId, rewardId: reward.id, pointsSpent: reward.pointsCost },
      });
      return NextResponse.json({ redemption }, { status: 201 });
    }

    const rec = await prisma.recognition.create({
      data: {
        fromEmployeeId: session.employeeId,
        toEmployeeId: body.toEmployeeId,
        badgeId: body.badgeId,
        message: body.message,
      },
    });
    return NextResponse.json({ recognition: rec }, { status: 201 });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "ERROR" }, { status: 500 });
  }
}
