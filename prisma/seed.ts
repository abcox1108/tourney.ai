import { PrismaClient, StaffRole, TournamentFormat } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const club = await prisma.club.upsert({
    where: { code: 'club-classic' },
    update: {},
    create: { name: 'Lakeview Private Club', code: 'club-classic' },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@tourney.ai' },
    update: {},
    create: {
      clubId: club.id,
      email: 'admin@tourney.ai',
      displayName: 'Club Admin',
      inviteCodeHash: 'demo-invite-123',
    },
  });

  await prisma.userRole.upsert({
    where: { userId_role: { userId: admin.id, role: StaffRole.ADMIN } },
    update: {},
    create: { userId: admin.id, role: StaffRole.ADMIN },
  });

  const members = await Promise.all(
    ['Alice Green', 'Ben Carter', 'Chris Miles', 'Dana Fox'].map((name, idx) =>
      prisma.user.upsert({
        where: { email: `member${idx + 1}@tourney.ai` },
        update: {},
        create: {
          clubId: club.id,
          email: `member${idx + 1}@tourney.ai`,
          displayName: name,
          memberNumber: `M-${idx + 1}`,
          inviteCodeHash: 'PLAYNOW',
        },
      }),
    ),
  );

  const existingCourse = await prisma.course.findFirst({
    where: { clubId: club.id, name: 'Lakeview Championship Course' },
  });
  const course = existingCourse
    ? existingCourse
    : await prisma.course.create({
        data: { clubId: club.id, name: 'Lakeview Championship Course' },
      });

  const holeCount = await prisma.hole.count({ where: { courseId: course.id } });
  if (holeCount === 0) {
    const holes = Array.from({ length: 18 }).map((_, i) => ({
      courseId: course.id,
      number: i + 1,
      par: [3, 4, 4, 5, 4, 3, 5, 4, 4, 4, 5, 3, 4, 4, 5, 3, 4, 4][i],
      strokeIndex: ((i * 7) % 18) + 1,
      yards: 320 + (i % 5) * 20,
    }));
    await prisma.hole.createMany({ data: holes });
  }

  const teeSet =
    (await prisma.teeSet.findFirst({ where: { courseId: course.id, name: 'Blue' } })) ??
    (await prisma.teeSet.create({
      data: { courseId: course.id, name: 'Blue', rating: 72.1, slope: 131 },
    }));

  const existingEvent = await prisma.event.findFirst({
    where: { clubId: club.id, name: 'Club Classic Invitational' },
    include: { rounds: true, groups: true, players: true },
  });
  const event =
    existingEvent ??
    (await prisma.event.create({
      data: {
        clubId: club.id,
        name: 'Club Classic Invitational',
        format: TournamentFormat.STROKE_PLAY,
        inviteCode: 'PLAYNOW',
        startDate: new Date(),
        endDate: new Date(Date.now() + 86400000),
      },
      include: { rounds: true, groups: true, players: true },
    }));

  const round =
    event.rounds[0] ??
    (await prisma.round.create({
      data: {
        eventId: event.id,
        roundNumber: 1,
        courseId: course.id,
        teeSetId: teeSet.id,
        startsAt: new Date(Date.now() + 3600000),
      },
    }));

  const group =
    event.groups[0] ??
    (await prisma.group.create({
      data: {
        eventId: event.id,
        roundId: round.id,
        groupNumber: 1,
        teeTime: new Date(Date.now() + 3600000),
      },
    }));

  for (const [idx, member] of members.entries()) {
    await prisma.eventPlayer.upsert({
      where: { eventId_userId: { eventId: event.id, userId: member.id } },
      update: {},
      create: {
        eventId: event.id,
        userId: member.id,
        groupId: group.id,
        handicapIndex: 8 + idx,
        teamName: idx < 2 ? 'Falcons' : 'Eagles',
      },
    });
  }

  console.log(`Seed complete. Demo event: ${event.name} (${event.id}) invite: PLAYNOW`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
