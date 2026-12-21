import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CanonicalMuscleKeySchema,
  CanonicalOrganKeySchema,
  FITNESS_STUDIO_TITLE,
  FitnessLanguageSchema,
  FitnessReaderSectionSchema,
  type AdminDeleteFitnessEntityResponse,
  type CanonicalMuscleKey,
  type CanonicalOrganKey,
  type FitnessCatalogFilterQuery,
  type FitnessDisciplineCounts,
  type FitnessLanguage,
  type FitnessLessonCard,
  type FitnessLessonDetail,
  type FitnessLessonListResponse,
  type FitnessLessonStepNode,
  type FitnessMasteryStatus,
  type FitnessOverviewResponse,
  type FitnessPathListResponse,
  type FitnessPathSummary,
  type FitnessPublicShowcaseResponse,
  type FitnessReaderSection,
  type FitnessUserProgressSummary,
  type ParsedAdminCreateFitnessLessonRequest,
  type ParsedAdminCreateFitnessPathRequest,
  type ParsedAdminUpdateFitnessLessonRequest,
  type ParsedAdminUpdateFitnessPathRequest,
  type ParsedUpsertFitnessLessonProgressRequest,
  type UpsertFitnessLessonProgressResponse,
} from "@repo/contracts";
import type {
  FitnessLesson,
  FitnessLessonProgress,
  FitnessPath,
  Prisma,
} from "@repo/database";
import { DatabaseService } from "../../database/database.module";
import type { AuthenticatedRequestUser } from "../core";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type LessonWithRelations = FitnessLesson & {
  path?: {
    id: string;
    slug: string;
    titleEn: string;
    titleHi: string;
  } | null;
  primaryPrerequisite?: FitnessLesson | null;
};

type PathWithLessons = FitnessPath & {
  lessons: LessonWithRelations[];
};

/**
 * Domain service for the `fitness` bounded context
 * ("Fitness Studio — Yoga, Calisthenics & Meditation").
 *
 * STRICT ARCHITECTURE BOUNDARIES (AGENTS.md Rules 1 & 2):
 * - Queries and mutates ONLY models in the `fitness` PostgreSQL schema
 *   (`FitnessPath`, `FitnessLesson`, `FitnessLessonProgress`).
 * - Stores `tenantId` and `userId` strictly as opaque scalar UUIDs with zero
 *   cross-schema foreign keys or SQL joins.
 */
@Injectable()
export class FitnessService {
  constructor(private readonly db: DatabaseService) {}

  // ==========================================================================
  // Public Showcase (Read-Only Global Content, Zero Private Tenant Data)
  // ==========================================================================

  async getPublicShowcase(): Promise<FitnessPublicShowcaseResponse> {
    const globalPaths = await this.db.fitnessPath.findMany({
      where: {
        tenantId: null,
        isPublished: true,
      },
      include: {
        lessons: {
          where: {
            tenantId: null,
            isPublished: true,
          },
          include: {
            path: {
              select: { id: true, slug: true, titleEn: true, titleHi: true },
            },
            primaryPrerequisite: true,
          },
          orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
        },
      },
      orderBy: [{ createdAt: "asc" }],
    });

    const emptyProgressMap = new Map<string, FitnessLessonProgress>();
    const mappedPaths = globalPaths.map((path) =>
      this.mapPathSummary(path, emptyProgressMap),
    );

    const allGlobalLessons = globalPaths.flatMap((path) => path.lessons);
    const disciplineCounts = this.computeDisciplineCounts(allGlobalLessons);

    // Build full interactive sample lessons (one per discipline + full Hatha mastery target)
    const sampleCandidates: LessonWithRelations[] = [];
    const shirshasana = allGlobalLessons.find(
      (lesson) =>
        lesson.discipline === "YOGA" &&
        (lesson.slug.includes("shirshasana") || lesson.stepOrder === 4),
    );
    const yogaFoundation = allGlobalLessons.find(
      (lesson) => lesson.discipline === "YOGA" && lesson.stepOrder === 1,
    );
    const calisthenicsFeatured = allGlobalLessons.find(
      (lesson) =>
        lesson.discipline === "CALISTHENICS" &&
        (lesson.stepOrder === 4 || lesson.stepOrder === 1),
    );
    const meditationFeatured = allGlobalLessons.find(
      (lesson) => lesson.discipline === "MEDITATION",
    );

    for (const candidate of [
      shirshasana,
      yogaFoundation,
      calisthenicsFeatured,
      meditationFeatured,
    ]) {
      if (candidate && !sampleCandidates.some((item) => item.id === candidate.id)) {
        sampleCandidates.push(candidate);
      }
    }

    if (sampleCandidates.length === 0 && allGlobalLessons[0]) {
      sampleCandidates.push(allGlobalLessons[0]);
    }

    const sampleLessons = sampleCandidates.map((lesson) => {
      const siblingSteps = lesson.pathId
        ? (globalPaths.find((p) => p.id === lesson.pathId)?.lessons ?? [lesson])
        : [lesson];
      return this.mapLessonDetail(lesson, siblingSteps, emptyProgressMap);
    });

    return {
      studioTitle: FITNESS_STUDIO_TITLE,
      disciplineCounts,
      paths: mappedPaths,
      featuredLesson: sampleLessons[0] ?? null,
      sampleLessons,
    };
  }

  // ==========================================================================
  // Workspace Overview, Paths, Lessons & Progress
  // ==========================================================================

  async getOverview(principal: AuthenticatedRequestUser): Promise<FitnessOverviewResponse> {
    const isAdmin = this.isPrincipalAdmin(principal);
    return this.getOverviewForScope(principal.tenantId, principal.userId, isAdmin);
  }

  async getOverviewForScope(
    tenantId: string,
    userId: string,
    includeTenantDrafts = false,
  ): Promise<FitnessOverviewResponse> {
    const visibilityWhere = this.buildContentVisibilityWhere(tenantId, includeTenantDrafts);

    const [paths, standaloneOrAllLessons, progressRows] = await Promise.all([
      this.db.fitnessPath.findMany({
        where: visibilityWhere,
        include: {
          lessons: {
            where: visibilityWhere,
            include: {
              path: {
                select: { id: true, slug: true, titleEn: true, titleHi: true },
              },
              primaryPrerequisite: true,
            },
            orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
          },
        },
        orderBy: [{ discipline: "asc" }, { createdAt: "asc" }],
      }),
      this.db.fitnessLesson.findMany({
        where: visibilityWhere,
        include: {
          path: {
            select: { id: true, slug: true, titleEn: true, titleHi: true },
          },
          primaryPrerequisite: true,
        },
        orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
      }),
      this.db.fitnessLessonProgress.findMany({
        where: {
          tenantId,
          userId,
        },
        orderBy: [{ lastPracticedAt: "desc" }],
      }),
    ]);

    const visibleLessonIds = new Set(standaloneOrAllLessons.map((lesson) => lesson.id));
    const scopedProgressRows = progressRows.filter((row) => visibleLessonIds.has(row.lessonId));
    const progressMap = new Map<string, FitnessLessonProgress>(
      scopedProgressRows.map((row) => [row.lessonId, row]),
    );

    const mappedPaths = paths.map((path) => this.mapPathSummary(path, progressMap));
    const disciplineCounts = this.computeDisciplineCounts(standaloneOrAllLessons);

    let totalPracticeSessions = 0;
    let totalPracticeMinutes = 0;
    let masteredCount = 0;
    let inProgressCount = 0;

    for (const row of scopedProgressRows) {
      totalPracticeSessions += row.practiceCount;
      totalPracticeMinutes += row.totalPracticeMinutes;
      if (row.status === "MASTERED") {
        masteredCount += 1;
      } else if (row.status === "IN_PROGRESS") {
        inProgressCount += 1;
      }
    }

    const activePathsCount = mappedPaths.filter(
      (path) => path.inProgressCount > 0 || path.masteredCount > 0,
    ).length;

    const currentStreakDays = this.computePracticeStreakDays(
      scopedProgressRows.filter((row) => row.practiceCount > 0),
    );

    // Build Continue Practicing shelf: recent IN_PROGRESS lessons first, then foundational steps
    const lessonById = new Map(standaloneOrAllLessons.map((l) => [l.id, l]));
    const continueCandidates: LessonWithRelations[] = [];

    for (const progress of scopedProgressRows) {
      if (progress.status === "IN_PROGRESS") {
        const found = lessonById.get(progress.lessonId);
        if (found) {
          continueCandidates.push(found);
        }
      }
    }

    if (continueCandidates.length < 4) {
      for (const lesson of standaloneOrAllLessons) {
        const status = progressMap.get(lesson.id)?.status ?? "NOT_STARTED";
        if (
          status !== "MASTERED" &&
          !continueCandidates.some((existing) => existing.id === lesson.id)
        ) {
          continueCandidates.push(lesson);
        }
        if (continueCandidates.length >= 4) {
          break;
        }
      }
    }

    return {
      studioTitle: FITNESS_STUDIO_TITLE,
      metrics: {
        totalPracticeSessions,
        totalPracticeMinutes,
        masteredCount,
        inProgressCount,
        totalLessonsCount: standaloneOrAllLessons.length,
        activePathsCount,
        currentStreakDays,
      },
      disciplineCounts,
      continuePracticing: continueCandidates
        .slice(0, 4)
        .map((lesson) => this.mapLessonCard(lesson, progressMap)),
      paths: mappedPaths,
    };
  }

  async listPaths(
    principal: AuthenticatedRequestUser,
    query: FitnessCatalogFilterQuery,
  ): Promise<FitnessPathListResponse> {
    const isAdmin = this.isPrincipalAdmin(principal);
    const visibilityWhere = this.buildContentVisibilityWhere(principal.tenantId, isAdmin);
    const searchClause = query.search?.trim();

    const where: Prisma.FitnessPathWhereInput = {
      AND: [
        visibilityWhere,
        ...(query.discipline ? [{ discipline: query.discipline }] : []),
        ...(query.difficulty ? [{ difficulty: query.difficulty }] : []),
        ...(query.style
          ? [{ style: { equals: query.style, mode: "insensitive" as const } }]
          : []),
        ...(searchClause
          ? [
              {
                OR: [
                  { titleEn: { contains: searchClause, mode: "insensitive" as const } },
                  { titleHi: { contains: searchClause, mode: "insensitive" as const } },
                  { descriptionEn: { contains: searchClause, mode: "insensitive" as const } },
                  { descriptionHi: { contains: searchClause, mode: "insensitive" as const } },
                  { style: { contains: searchClause, mode: "insensitive" as const } },
                ],
              },
            ]
          : []),
      ],
    };

    const [paths, progressRows] = await Promise.all([
      this.db.fitnessPath.findMany({
        where,
        include: {
          lessons: {
            where: visibilityWhere,
            include: {
              path: {
                select: { id: true, slug: true, titleEn: true, titleHi: true },
              },
              primaryPrerequisite: true,
            },
            orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
          },
        },
        orderBy: [{ discipline: "asc" }, { createdAt: "asc" }],
      }),
      this.db.fitnessLessonProgress.findMany({
        where: {
          tenantId: principal.tenantId,
          userId: principal.userId,
        },
      }),
    ]);

    const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));

    return {
      paths: paths.map((path) => this.mapPathSummary(path, progressMap)),
    };
  }

  async getPathDetail(
    principal: AuthenticatedRequestUser,
    idOrSlug: string,
  ): Promise<FitnessPathSummary> {
    const isAdmin = this.isPrincipalAdmin(principal);
    const visibilityWhere = this.buildContentVisibilityWhere(principal.tenantId, isAdmin);
    const lookupWhere: Prisma.FitnessPathWhereInput = UUID_REGEX.test(idOrSlug)
      ? { AND: [visibilityWhere, { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }] }
      : { AND: [visibilityWhere, { slug: idOrSlug }] };

    const [candidates, progressRows] = await Promise.all([
      this.db.fitnessPath.findMany({
        where: lookupWhere,
        include: {
          lessons: {
            where: visibilityWhere,
            include: {
              path: {
                select: { id: true, slug: true, titleEn: true, titleHi: true },
              },
              primaryPrerequisite: true,
            },
            orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
          },
        },
      }),
      this.db.fitnessLessonProgress.findMany({
        where: {
          tenantId: principal.tenantId,
          userId: principal.userId,
        },
      }),
    ]);

    const selected =
      candidates.find((item) => item.tenantId === principal.tenantId) ?? candidates[0];

    if (!selected) {
      throw new NotFoundException({
        code: "FITNESS_PATH_NOT_FOUND",
        message: `Progression path '${idOrSlug}' was not found`,
      });
    }

    const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));
    return this.mapPathSummary(selected, progressMap);
  }

  async listLessons(
    principal: AuthenticatedRequestUser,
    query: FitnessCatalogFilterQuery,
  ): Promise<FitnessLessonListResponse> {
    const isAdmin = this.isPrincipalAdmin(principal);
    const visibilityWhere = this.buildContentVisibilityWhere(principal.tenantId, isAdmin);
    const searchClause = query.search?.trim();

    const where: Prisma.FitnessLessonWhereInput = {
      AND: [
        visibilityWhere,
        ...(query.discipline ? [{ discipline: query.discipline }] : []),
        ...(query.difficulty ? [{ difficulty: query.difficulty }] : []),
        ...(query.pathId ? [{ pathId: query.pathId }] : []),
        ...(query.style
          ? [{ style: { equals: query.style, mode: "insensitive" as const } }]
          : []),
        ...(query.category
          ? [{ category: { equals: query.category, mode: "insensitive" as const } }]
          : []),
        ...(searchClause
          ? [
              {
                OR: [
                  { titleEn: { contains: searchClause, mode: "insensitive" as const } },
                  { titleHi: { contains: searchClause, mode: "insensitive" as const } },
                  { subtitleEn: { contains: searchClause, mode: "insensitive" as const } },
                  { subtitleHi: { contains: searchClause, mode: "insensitive" as const } },
                  {
                    sanskritOrAltName: {
                      contains: searchClause,
                      mode: "insensitive" as const,
                    },
                  },
                  { style: { contains: searchClause, mode: "insensitive" as const } },
                  { category: { contains: searchClause, mode: "insensitive" as const } },
                ],
              },
            ]
          : []),
      ],
    };

    const [lessons, progressRows] = await Promise.all([
      this.db.fitnessLesson.findMany({
        where,
        include: {
          path: {
            select: { id: true, slug: true, titleEn: true, titleHi: true },
          },
          primaryPrerequisite: true,
        },
        orderBy: [{ discipline: "asc" }, { stepOrder: "asc" }, { createdAt: "asc" }],
      }),
      this.db.fitnessLessonProgress.findMany({
        where: {
          tenantId: principal.tenantId,
          userId: principal.userId,
        },
      }),
    ]);

    const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));

    return {
      lessons: lessons.map((lesson) => this.mapLessonCard(lesson, progressMap)),
    };
  }

  async getLessonDetail(
    principal: AuthenticatedRequestUser,
    idOrSlug: string,
  ): Promise<FitnessLessonDetail> {
    const isAdmin = this.isPrincipalAdmin(principal);
    const visibilityWhere = this.buildContentVisibilityWhere(principal.tenantId, isAdmin);
    const lookupWhere: Prisma.FitnessLessonWhereInput = UUID_REGEX.test(idOrSlug)
      ? { AND: [visibilityWhere, { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }] }
      : { AND: [visibilityWhere, { slug: idOrSlug }] };

    const candidates = await this.db.fitnessLesson.findMany({
      where: lookupWhere,
      include: {
        path: {
          select: { id: true, slug: true, titleEn: true, titleHi: true },
        },
        primaryPrerequisite: true,
      },
    });

    const lesson =
      candidates.find((item) => item.tenantId === principal.tenantId) ?? candidates[0];

    if (!lesson) {
      throw new NotFoundException({
        code: "FITNESS_LESSON_NOT_FOUND",
        message: `Fitness lesson '${idOrSlug}' was not found`,
      });
    }

    const [siblingSteps, dependentLessons, progressRows] = await Promise.all([
      lesson.pathId
        ? this.db.fitnessLesson.findMany({
            where: {
              AND: [visibilityWhere, { pathId: lesson.pathId }],
            },
            orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
          })
        : Promise.resolve([lesson]),
      this.db.fitnessLesson.findMany({
        where: {
          AND: [visibilityWhere, { primaryPrerequisiteId: lesson.id }],
        },
        orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
        take: 1,
      }),
      this.db.fitnessLessonProgress.findMany({
        where: {
          tenantId: principal.tenantId,
          userId: principal.userId,
        },
      }),
    ]);

    const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));
    return this.mapLessonDetail(
      lesson,
      siblingSteps,
      progressMap,
      dependentLessons[0] ?? null,
    );
  }

  async upsertLessonProgress(
    principal: AuthenticatedRequestUser,
    lessonId: string,
    input: ParsedUpsertFitnessLessonProgressRequest,
  ): Promise<UpsertFitnessLessonProgressResponse> {
    const isAdmin = this.isPrincipalAdmin(principal);
    const visibilityWhere = this.buildContentVisibilityWhere(principal.tenantId, isAdmin);

    const lesson = await this.db.fitnessLesson.findFirst({
      where: {
        AND: [{ id: lessonId }, visibilityWhere],
      },
      select: { id: true },
    });

    if (!lesson) {
      throw new NotFoundException({
        code: "FITNESS_LESSON_NOT_FOUND",
        message: "Target fitness lesson does not exist or is not visible to your workspace",
      });
    }

    const existing = await this.db.fitnessLessonProgress.findUnique({
      where: {
        tenantId_userId_lessonId: {
          tenantId: principal.tenantId,
          userId: principal.userId,
          lessonId,
        },
      },
    });

    const now = new Date();
    let saved: FitnessLessonProgress;

    if (!existing) {
      const nextStatus: FitnessMasteryStatus = input.status ?? "IN_PROGRESS";
      const initialPracticeCount = input.incrementPractice
        ? 1
        : nextStatus === "NOT_STARTED"
          ? 0
          : 1;

      saved = await this.db.fitnessLessonProgress.create({
        data: {
          tenantId: principal.tenantId,
          userId: principal.userId,
          lessonId,
          status: nextStatus,
          practiceCount: initialPracticeCount,
          totalPracticeMinutes: input.practiceMinutes,
          preferredLanguage: input.preferredLanguage ?? "hi",
          notes: input.notes ?? null,
          lastPracticedAt: now,
        },
      });
    } else {
      const nextStatus: FitnessMasteryStatus = input.status ?? existing.status;
      const addedCount = input.incrementPractice ? 1 : 0;
      const touchTimestamp =
        input.incrementPractice ||
        input.practiceMinutes > 0 ||
        (input.status !== undefined && input.status !== existing.status);

      saved = await this.db.fitnessLessonProgress.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          practiceCount: existing.practiceCount + addedCount,
          totalPracticeMinutes: existing.totalPracticeMinutes + input.practiceMinutes,
          preferredLanguage: input.preferredLanguage ?? existing.preferredLanguage,
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(touchTimestamp ? { lastPracticedAt: now } : {}),
        },
      });
    }

    return {
      lessonId,
      progress: this.mapUserProgress(saved),
    };
  }

  // ==========================================================================
  // Admin Content Studio Mutations (Scoped to Authenticated Tenant)
  // ==========================================================================

  async adminCreatePath(
    principal: AuthenticatedRequestUser,
    input: ParsedAdminCreateFitnessPathRequest,
  ): Promise<FitnessPathSummary> {
    const slug = await this.resolveUniquePathSlug(
      principal.tenantId,
      input.slug,
      input.titleEn,
    );

    const created = await this.db.fitnessPath.create({
      data: {
        tenantId: principal.tenantId,
        slug,
        discipline: input.discipline,
        style: input.style,
        difficulty: input.difficulty,
        titleEn: input.titleEn,
        titleHi: input.titleHi,
        descriptionEn: input.descriptionEn,
        descriptionHi: input.descriptionHi,
        coverImageUrl: input.coverImageUrl ?? null,
        estimatedWeeks: input.estimatedWeeks,
        isPublished: input.isPublished,
      },
      include: {
        lessons: {
          include: {
            path: {
              select: { id: true, slug: true, titleEn: true, titleHi: true },
            },
            primaryPrerequisite: true,
          },
          orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    return this.mapPathSummary(created, new Map());
  }

  async adminUpdatePath(
    principal: AuthenticatedRequestUser,
    pathId: string,
    input: ParsedAdminUpdateFitnessPathRequest,
  ): Promise<FitnessPathSummary> {
    const existing = await this.assertMutableTenantPath(principal.tenantId, pathId);

    const slug =
      input.slug !== undefined
        ? await this.resolveUniquePathSlug(
            principal.tenantId,
            input.slug,
            input.titleEn ?? existing.titleEn,
            existing.id,
          )
        : existing.slug;

    const updated = await this.db.fitnessPath.update({
      where: { id: existing.id },
      data: {
        slug,
        ...(input.discipline !== undefined ? { discipline: input.discipline } : {}),
        ...(input.style !== undefined ? { style: input.style } : {}),
        ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
        ...(input.titleEn !== undefined ? { titleEn: input.titleEn } : {}),
        ...(input.titleHi !== undefined ? { titleHi: input.titleHi } : {}),
        ...(input.descriptionEn !== undefined
          ? { descriptionEn: input.descriptionEn }
          : {}),
        ...(input.descriptionHi !== undefined
          ? { descriptionHi: input.descriptionHi }
          : {}),
        ...(input.coverImageUrl !== undefined
          ? { coverImageUrl: input.coverImageUrl }
          : {}),
        ...(input.estimatedWeeks !== undefined
          ? { estimatedWeeks: input.estimatedWeeks }
          : {}),
        ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
      },
      include: {
        lessons: {
          include: {
            path: {
              select: { id: true, slug: true, titleEn: true, titleHi: true },
            },
            primaryPrerequisite: true,
          },
          orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    const progressRows = await this.db.fitnessLessonProgress.findMany({
      where: { tenantId: principal.tenantId, userId: principal.userId },
    });

    return this.mapPathSummary(
      updated,
      new Map(progressRows.map((row) => [row.lessonId, row])),
    );
  }

  async adminDeletePath(
    principal: AuthenticatedRequestUser,
    pathId: string,
  ): Promise<AdminDeleteFitnessEntityResponse> {
    const existing = await this.assertMutableTenantPath(principal.tenantId, pathId);
    await this.db.fitnessPath.delete({ where: { id: existing.id } });
    return {
      id: existing.id,
      deleted: true,
    };
  }

  async adminCreateLesson(
    principal: AuthenticatedRequestUser,
    input: ParsedAdminCreateFitnessLessonRequest,
  ): Promise<FitnessLessonDetail> {
    await this.validateLessonReferences(
      principal.tenantId,
      input.pathId ?? null,
      input.primaryPrerequisiteId ?? null,
    );

    const slug = await this.resolveUniqueLessonSlug(
      principal.tenantId,
      input.slug,
      input.titleEn,
    );

    const created = await this.db.fitnessLesson.create({
      data: {
        tenantId: principal.tenantId,
        pathId: input.pathId ?? null,
        primaryPrerequisiteId: input.primaryPrerequisiteId ?? null,
        stepOrder: input.stepOrder,
        slug,
        discipline: input.discipline,
        style: input.style,
        category: input.category,
        difficulty: input.difficulty,
        durationMinutes: input.durationMinutes,
        sanskritOrAltName: input.sanskritOrAltName ?? null,
        titleEn: input.titleEn,
        titleHi: input.titleHi,
        subtitleEn: input.subtitleEn,
        subtitleHi: input.subtitleHi,
        youtubeVideoId: input.youtubeVideoId,
        anatomyImageUrl: input.anatomyImageUrl ?? null,
        targetMusclesPrimary: input.targetMusclesPrimary,
        targetMusclesSecondary: input.targetMusclesSecondary,
        targetOrgans: input.targetOrgans,
        readerSectionsEn: input.readerSectionsEn,
        readerSectionsHi: input.readerSectionsHi,
        audioUrlEn: input.audioUrlEn ?? null,
        audioUrlHi: input.audioUrlHi ?? null,
        isPublished: input.isPublished,
      },
    });

    return this.getLessonDetail(principal, created.id);
  }

  async adminUpdateLesson(
    principal: AuthenticatedRequestUser,
    lessonId: string,
    input: ParsedAdminUpdateFitnessLessonRequest,
  ): Promise<FitnessLessonDetail> {
    const existing = await this.assertMutableTenantLesson(principal.tenantId, lessonId);

    const nextPathId =
      input.pathId !== undefined ? input.pathId : existing.pathId;
    const nextPrerequisiteId =
      input.primaryPrerequisiteId !== undefined
        ? input.primaryPrerequisiteId
        : existing.primaryPrerequisiteId;

    if (nextPrerequisiteId && nextPrerequisiteId === existing.id) {
      throw new BadRequestException({
        code: "INVALID_PREREQUISITE_CYCLE",
        message: "A lesson cannot reference itself as its primary prerequisite",
      });
    }

    await this.validateLessonReferences(
      principal.tenantId,
      nextPathId,
      nextPrerequisiteId,
    );

    const slug =
      input.slug !== undefined
        ? await this.resolveUniqueLessonSlug(
            principal.tenantId,
            input.slug,
            input.titleEn ?? existing.titleEn,
            existing.id,
          )
        : existing.slug;

    await this.db.fitnessLesson.update({
      where: { id: existing.id },
      data: {
        slug,
        ...(input.pathId !== undefined ? { pathId: input.pathId } : {}),
        ...(input.primaryPrerequisiteId !== undefined
          ? { primaryPrerequisiteId: input.primaryPrerequisiteId }
          : {}),
        ...(input.stepOrder !== undefined ? { stepOrder: input.stepOrder } : {}),
        ...(input.discipline !== undefined ? { discipline: input.discipline } : {}),
        ...(input.style !== undefined ? { style: input.style } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
        ...(input.durationMinutes !== undefined
          ? { durationMinutes: input.durationMinutes }
          : {}),
        ...(input.sanskritOrAltName !== undefined
          ? { sanskritOrAltName: input.sanskritOrAltName }
          : {}),
        ...(input.titleEn !== undefined ? { titleEn: input.titleEn } : {}),
        ...(input.titleHi !== undefined ? { titleHi: input.titleHi } : {}),
        ...(input.subtitleEn !== undefined ? { subtitleEn: input.subtitleEn } : {}),
        ...(input.subtitleHi !== undefined ? { subtitleHi: input.subtitleHi } : {}),
        ...(input.youtubeVideoId !== undefined
          ? { youtubeVideoId: input.youtubeVideoId }
          : {}),
        ...(input.anatomyImageUrl !== undefined
          ? { anatomyImageUrl: input.anatomyImageUrl }
          : {}),
        ...(input.targetMusclesPrimary !== undefined
          ? { targetMusclesPrimary: input.targetMusclesPrimary }
          : {}),
        ...(input.targetMusclesSecondary !== undefined
          ? { targetMusclesSecondary: input.targetMusclesSecondary }
          : {}),
        ...(input.targetOrgans !== undefined
          ? { targetOrgans: input.targetOrgans }
          : {}),
        ...(input.readerSectionsEn !== undefined
          ? { readerSectionsEn: input.readerSectionsEn }
          : {}),
        ...(input.readerSectionsHi !== undefined
          ? { readerSectionsHi: input.readerSectionsHi }
          : {}),
        ...(input.audioUrlEn !== undefined ? { audioUrlEn: input.audioUrlEn } : {}),
        ...(input.audioUrlHi !== undefined ? { audioUrlHi: input.audioUrlHi } : {}),
        ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
      },
    });

    return this.getLessonDetail(principal, existing.id);
  }

  async adminDeleteLesson(
    principal: AuthenticatedRequestUser,
    lessonId: string,
  ): Promise<AdminDeleteFitnessEntityResponse> {
    const existing = await this.assertMutableTenantLesson(principal.tenantId, lessonId);
    await this.db.fitnessLesson.delete({ where: { id: existing.id } });
    return {
      id: existing.id,
      deleted: true,
    };
  }

  // ==========================================================================
  // Internal Domain Helpers & Mappers
  // ==========================================================================

  private isPrincipalAdmin(principal: AuthenticatedRequestUser): boolean {
    return (
      principal.role === "OWNER" ||
      principal.role === "ADMIN" ||
      principal.roles.includes("OWNER") ||
      principal.roles.includes("ADMIN")
    );
  }

  private buildContentVisibilityWhere(
    tenantId: string,
    includeTenantDrafts: boolean,
  ): { OR: Array<{ tenantId: string | null; isPublished?: boolean }> } {
    return {
      OR: [
        { tenantId: null, isPublished: true },
        includeTenantDrafts
          ? { tenantId }
          : { tenantId, isPublished: true },
      ],
    };
  }

  private async assertMutableTenantPath(
    tenantId: string,
    pathId: string,
  ): Promise<FitnessPath> {
    const found = await this.db.fitnessPath.findUnique({
      where: { id: pathId },
    });

    if (!found || (found.tenantId !== null && found.tenantId !== tenantId)) {
      throw new NotFoundException({
        code: "FITNESS_PATH_NOT_FOUND",
        message: "Progression path not found in your workspace",
      });
    }

    if (found.tenantId === null) {
      throw new ForbiddenException({
        code: "GLOBAL_CATALOG_IMMUTABLE",
        message:
          "Global platform-seeded progression paths cannot be directly overwritten by tenant admins. Clone or create a workspace path instead.",
      });
    }

    return found;
  }

  private async assertMutableTenantLesson(
    tenantId: string,
    lessonId: string,
  ): Promise<FitnessLesson> {
    const found = await this.db.fitnessLesson.findUnique({
      where: { id: lessonId },
    });

    if (!found || (found.tenantId !== null && found.tenantId !== tenantId)) {
      throw new NotFoundException({
        code: "FITNESS_LESSON_NOT_FOUND",
        message: "Fitness lesson not found in your workspace",
      });
    }

    if (found.tenantId === null) {
      throw new ForbiddenException({
        code: "GLOBAL_CATALOG_IMMUTABLE",
        message:
          "Global platform-seeded lessons cannot be directly overwritten by tenant admins. Clone or create a workspace lesson instead.",
      });
    }

    return found;
  }

  private async validateLessonReferences(
    tenantId: string,
    pathId: string | null,
    primaryPrerequisiteId: string | null,
  ): Promise<void> {
    const scopeOr = [{ tenantId: null }, { tenantId }];

    if (pathId) {
      const validPath = await this.db.fitnessPath.findFirst({
        where: { id: pathId, OR: scopeOr },
        select: { id: true },
      });
      if (!validPath) {
        throw new NotFoundException({
          code: "FITNESS_PATH_NOT_FOUND",
          message: "Referenced progression path does not exist in global or tenant scope",
        });
      }
    }

    if (primaryPrerequisiteId) {
      const validPrereq = await this.db.fitnessLesson.findFirst({
        where: { id: primaryPrerequisiteId, OR: scopeOr },
        select: { id: true },
      });
      if (!validPrereq) {
        throw new NotFoundException({
          code: "PREREQUISITE_LESSON_NOT_FOUND",
          message: "Referenced primary prerequisite lesson does not exist in global or tenant scope",
        });
      }
    }
  }

  private slugify(raw: string): string {
    const base = raw
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 88);
    return base.length >= 2 ? base : `studio-item-${Date.now().toString(36)}`;
  }

  private async resolveUniquePathSlug(
    tenantId: string,
    explicitSlug: string | undefined,
    fallbackTitle: string,
    excludeId?: string,
  ): Promise<string> {
    const baseSlug = explicitSlug ?? this.slugify(fallbackTitle);
    const conflict = await this.db.fitnessPath.findFirst({
      where: {
        slug: baseSlug,
        OR: [{ tenantId: null }, { tenantId }],
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!conflict) {
      return baseSlug;
    }

    if (explicitSlug) {
      throw new ConflictException({
        code: "SLUG_ALREADY_EXISTS",
        message: `A progression path with slug '${explicitSlug}' already exists`,
      });
    }

    return `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;
  }

  private async resolveUniqueLessonSlug(
    tenantId: string,
    explicitSlug: string | undefined,
    fallbackTitle: string,
    excludeId?: string,
  ): Promise<string> {
    const baseSlug = explicitSlug ?? this.slugify(fallbackTitle);
    const conflict = await this.db.fitnessLesson.findFirst({
      where: {
        slug: baseSlug,
        OR: [{ tenantId: null }, { tenantId }],
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!conflict) {
      return baseSlug;
    }

    if (explicitSlug) {
      throw new ConflictException({
        code: "SLUG_ALREADY_EXISTS",
        message: `A fitness lesson with slug '${explicitSlug}' already exists`,
      });
    }

    return `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;
  }

  private computeDisciplineCounts(lessons: readonly FitnessLesson[]): FitnessDisciplineCounts {
    const counts: FitnessDisciplineCounts = {
      YOGA: 0,
      CALISTHENICS: 0,
      MEDITATION: 0,
    };
    for (const lesson of lessons) {
      counts[lesson.discipline] += 1;
    }
    return counts;
  }

  private computePracticeStreakDays(progressRows: readonly FitnessLessonProgress[]): number {
    if (progressRows.length === 0) {
      return 0;
    }

    const daySet = new Set<string>();
    for (const row of progressRows) {
      daySet.add(row.lastPracticedAt.toISOString().slice(0, 10));
    }

    const today = new Date();
    const todayKey = today.toISOString().slice(0, 10);
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const yesterdayKey = yesterday.toISOString().slice(0, 10);

    if (!daySet.has(todayKey) && !daySet.has(yesterdayKey)) {
      return 0;
    }

    let cursor = daySet.has(todayKey) ? today : yesterday;
    let streak = 0;
    while (daySet.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
    }

    return streak;
  }

  private mapPathSummary(
    path: PathWithLessons,
    progressMap: Map<string, FitnessLessonProgress>,
  ): FitnessPathSummary {
    const steps = path.lessons.map((lesson) => this.mapLessonCard(lesson, progressMap));
    const lessonCount = steps.length;
    let masteredCount = 0;
    let inProgressCount = 0;

    for (const step of steps) {
      if (step.userProgress?.status === "MASTERED") {
        masteredCount += 1;
      } else if (step.userProgress?.status === "IN_PROGRESS") {
        inProgressCount += 1;
      }
    }

    const completionPercent =
      lessonCount > 0 ? Math.round((masteredCount / lessonCount) * 100) : 0;

    return {
      id: path.id,
      tenantId: path.tenantId,
      isGlobal: path.tenantId === null,
      slug: path.slug,
      discipline: path.discipline,
      style: path.style,
      difficulty: path.difficulty,
      titleEn: path.titleEn,
      titleHi: path.titleHi,
      descriptionEn: path.descriptionEn,
      descriptionHi: path.descriptionHi,
      coverImageUrl: path.coverImageUrl,
      estimatedWeeks: path.estimatedWeeks,
      isPublished: path.isPublished,
      lessonCount,
      masteredCount,
      inProgressCount,
      completionPercent,
      steps,
      createdAt: path.createdAt.toISOString(),
      updatedAt: path.updatedAt.toISOString(),
    };
  }

  private mapStepNode(
    lesson: FitnessLesson,
    progressMap: Map<string, FitnessLessonProgress>,
  ): FitnessLessonStepNode {
    const progress = progressMap.get(lesson.id);
    return {
      id: lesson.id,
      slug: lesson.slug,
      stepOrder: lesson.stepOrder,
      discipline: lesson.discipline,
      style: lesson.style,
      category: lesson.category,
      difficulty: lesson.difficulty,
      durationMinutes: lesson.durationMinutes,
      sanskritOrAltName: lesson.sanskritOrAltName,
      titleEn: lesson.titleEn,
      titleHi: lesson.titleHi,
      masteryStatus: progress?.status ?? "NOT_STARTED",
    };
  }

  private mapLessonCard(
    lesson: LessonWithRelations,
    progressMap: Map<string, FitnessLessonProgress>,
  ): FitnessLessonCard {
    const progressRow = progressMap.get(lesson.id);
    return {
      id: lesson.id,
      tenantId: lesson.tenantId,
      isGlobal: lesson.tenantId === null,
      pathId: lesson.pathId,
      pathSlug: lesson.path?.slug ?? null,
      pathTitleEn: lesson.path?.titleEn ?? null,
      pathTitleHi: lesson.path?.titleHi ?? null,
      primaryPrerequisiteId: lesson.primaryPrerequisiteId,
      primaryPrerequisite: lesson.primaryPrerequisite
        ? this.mapStepNode(lesson.primaryPrerequisite, progressMap)
        : null,
      stepOrder: lesson.stepOrder,
      slug: lesson.slug,
      discipline: lesson.discipline,
      style: lesson.style,
      category: lesson.category,
      difficulty: lesson.difficulty,
      durationMinutes: lesson.durationMinutes,
      sanskritOrAltName: lesson.sanskritOrAltName,
      titleEn: lesson.titleEn,
      titleHi: lesson.titleHi,
      subtitleEn: lesson.subtitleEn,
      subtitleHi: lesson.subtitleHi,
      youtubeVideoId: lesson.youtubeVideoId,
      anatomyImageUrl: lesson.anatomyImageUrl,
      targetMusclesPrimary: this.parseMuscleArray(lesson.targetMusclesPrimary),
      targetMusclesSecondary: this.parseMuscleArray(lesson.targetMusclesSecondary),
      targetOrgans: this.parseOrganArray(lesson.targetOrgans),
      hasCustomAudioEn: Boolean(lesson.audioUrlEn),
      hasCustomAudioHi: Boolean(lesson.audioUrlHi),
      isPublished: lesson.isPublished,
      userProgress: progressRow ? this.mapUserProgress(progressRow) : null,
    };
  }

  private mapLessonDetail(
    lesson: LessonWithRelations,
    siblingSteps: readonly FitnessLesson[],
    progressMap: Map<string, FitnessLessonProgress>,
    fallbackDependentLesson: FitnessLesson | null = null,
  ): FitnessLessonDetail {
    const card = this.mapLessonCard(lesson, progressMap);
    const orderedSteps = [...siblingSteps].sort(
      (a, b) => a.stepOrder - b.stepOrder || a.createdAt.getTime() - b.createdAt.getTime(),
    );
    const pathSteps = orderedSteps.map((step) => this.mapStepNode(step, progressMap));

    const currentIdx = orderedSteps.findIndex((step) => step.id === lesson.id);
    const nextInPath =
      currentIdx !== -1 && currentIdx + 1 < orderedSteps.length
        ? orderedSteps[currentIdx + 1]
        : null;
    const nextLesson = nextInPath ?? fallbackDependentLesson;

    return {
      ...card,
      readerSectionsEn: this.parseReaderSections(
        lesson.readerSectionsEn,
        lesson.titleEn,
        lesson.subtitleEn,
      ),
      readerSectionsHi: this.parseReaderSections(
        lesson.readerSectionsHi,
        lesson.titleHi,
        lesson.subtitleHi,
      ),
      audioUrlEn: lesson.audioUrlEn,
      audioUrlHi: lesson.audioUrlHi,
      nextProgressionStep: nextLesson ? this.mapStepNode(nextLesson, progressMap) : null,
      pathSteps,
      createdAt: lesson.createdAt.toISOString(),
      updatedAt: lesson.updatedAt.toISOString(),
    };
  }

  private mapUserProgress(row: FitnessLessonProgress): FitnessUserProgressSummary {
    const langParsed = FitnessLanguageSchema.safeParse(row.preferredLanguage);
    const preferredLanguage: FitnessLanguage = langParsed.success ? langParsed.data : "hi";
    return {
      status: row.status,
      practiceCount: row.practiceCount,
      totalPracticeMinutes: row.totalPracticeMinutes,
      preferredLanguage,
      notes: row.notes,
      lastPracticedAt: row.lastPracticedAt.toISOString(),
    };
  }

  private parseMuscleArray(raw: Prisma.JsonValue): CanonicalMuscleKey[] {
    if (!Array.isArray(raw)) {
      return [];
    }
    const result: CanonicalMuscleKey[] = [];
    for (const item of raw) {
      const parsed = CanonicalMuscleKeySchema.safeParse(item);
      if (parsed.success && !result.includes(parsed.data)) {
        result.push(parsed.data);
      }
    }
    return result;
  }

  private parseOrganArray(raw: Prisma.JsonValue): CanonicalOrganKey[] {
    if (!Array.isArray(raw)) {
      return [];
    }
    const result: CanonicalOrganKey[] = [];
    for (const item of raw) {
      const parsed = CanonicalOrganKeySchema.safeParse(item);
      if (parsed.success && !result.includes(parsed.data)) {
        result.push(parsed.data);
      }
    }
    return result;
  }

  private parseReaderSections(
    raw: Prisma.JsonValue,
    fallbackHeading: string,
    fallbackBody: string,
  ): FitnessReaderSection[] {
    if (Array.isArray(raw)) {
      const sections: FitnessReaderSection[] = [];
      for (const entry of raw) {
        const parsed = FitnessReaderSectionSchema.safeParse(entry);
        if (parsed.success) {
          sections.push(parsed.data);
        }
      }
      if (sections.length > 0) {
        return sections;
      }
    }

    return [
      {
        heading: fallbackHeading,
        body:
          fallbackBody.length >= 10
            ? fallbackBody
            : `${fallbackHeading} — Guided studio instruction.`,
      },
    ];
  }
}
