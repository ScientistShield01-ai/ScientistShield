import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CanonicalChakraKeySchema,
  CanonicalMuscleKeySchema,
  CanonicalOrganKeySchema,
  FITNESS_STUDIO_TITLE,
  FitnessLanguageSchema,
  FitnessReaderSectionSchema,
  normalizeFitnessHierarchy,
  type AdminDeleteFitnessEntityResponse,
  type CanonicalChakraKey,
  type CanonicalMuscleKey,
  type CanonicalOrganKey,
  type FitnessCatalogFilterQuery,
  type FitnessDifficulty,
  type FitnessDiscipline,
  type FitnessDisciplineCounts,
  type FitnessHierarchyNodeStats,
  type FitnessHierarchySummary,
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
  type FitnessRelatedLessonSummary,
  type FitnessUserProgressSummary,
  type ParsedAdminCreateFitnessLessonRequest,
  type ParsedAdminCreateFitnessPathRequest,
  type ParsedAdminUpdateFitnessLessonRequest,
  type ParsedAdminUpdateFitnessPathRequest,
  type ParsedUpsertFitnessLessonProgressRequest,
  type UpsertFitnessLessonProgressResponse,
  type YogaSubModule,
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

type PathBasicRef = {
  id: string;
  stageNumber: number;
  slug: string;
  titleEn: string;
  titleHi: string;
};

type LessonWithRelations = FitnessLesson & {
  path?: PathBasicRef | null;
  primaryPrerequisite?: FitnessLesson | null;
};

type PathWithLessons = FitnessPath & {
  prerequisitePath?: {
    id: string;
    slug: string;
    titleEn: string;
    titleHi: string;
  } | null;
  lessons: LessonWithRelations[];
};

type HierarchyLessonLike = {
  id: string;
  discipline: FitnessDiscipline;
  yogaSubModule: YogaSubModule | null;
  difficulty: FitnessDifficulty;
};

type HierarchyPathLike = {
  discipline: FitnessDiscipline;
  yogaSubModule: YogaSubModule | null;
  difficulty: FitnessDifficulty;
};

const LESSON_RELATION_INCLUDE = {
  path: {
    select: {
      id: true,
      stageNumber: true,
      slug: true,
      titleEn: true,
      titleHi: true,
    },
  },
  primaryPrerequisite: true,
} as const;

const PREREQ_PATH_SELECT = {
  id: true,
  slug: true,
  titleEn: true,
  titleHi: true,
} as const;

/**
 * Domain service for the `fitness` bounded context
 * ("Fitness Studio — Yoga & Calisthenics").
 *
 * HIERARCHY:
 *   Fitness (root bounded context: `fitness`)
 *     ├── YOGA → YogaSubModule: ASANA (BEGINNER / INTERMEDIATE / ADVANCED),
 *     │          PRANAYAMA, BANDHA, MUDRA, MEDITATION
 *     └── CALISTHENICS → independent peer sub-module (`yogaSubModule` MUST be null)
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
        prerequisitePath: {
          select: PREREQ_PATH_SELECT,
        },
        lessons: {
          where: {
            tenantId: null,
            isPublished: true,
          },
          include: LESSON_RELATION_INCLUDE,
          orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
        },
      },
      orderBy: [{ stageNumber: "asc" }, { createdAt: "asc" }],
    });

    const emptyProgressMap = new Map<string, FitnessLessonProgress>();
    const mappedPaths = globalPaths.map((path) =>
      this.mapPathSummary(path, emptyProgressMap, false),
    );

    const allGlobalLessons = globalPaths.flatMap((path) => path.lessons);
    const globalLessonBySlug = new Map<string, LessonWithRelations>(
      allGlobalLessons.map((lesson) => [lesson.slug, lesson]),
    );
    const disciplineCounts = this.computeDisciplineCounts(allGlobalLessons);
    const hierarchySummary = this.computeHierarchySummary(
      globalPaths,
      allGlobalLessons,
      new Map(),
    );

    // Build rich interactive sample lessons spanning every hierarchy branch & stage
    const sampleCandidates: LessonWithRelations[] = [];
    const asanaBeginner = allGlobalLessons.find(
      (l) =>
        l.discipline === "YOGA" &&
        l.yogaSubModule === "ASANA" &&
        l.difficulty === "BEGINNER" &&
        l.stepOrder === 1,
    );
    const asanaIntermediateSirshasana = allGlobalLessons.find(
      (l) =>
        l.discipline === "YOGA" &&
        l.yogaSubModule === "ASANA" &&
        (l.slug.includes("sirshasana") || l.slug.includes("shirshasana")),
    );
    const asanaAdvancedMayurasana = allGlobalLessons.find(
      (l) =>
        l.discipline === "YOGA" &&
        l.yogaSubModule === "ASANA" &&
        l.difficulty === "ADVANCED",
    );
    const pranayamaNadiShodhana = allGlobalLessons.find(
      (l) => l.yogaSubModule === "PRANAYAMA" && l.slug.includes("nadi-shodhana"),
    );
    const pranayamaKumbhaka = allGlobalLessons.find(
      (l) => l.yogaSubModule === "PRANAYAMA" && l.slug.includes("kumbhaka"),
    );
    const bandhaMaha = allGlobalLessons.find(
      (l) => l.yogaSubModule === "BANDHA" && l.slug.includes("maha-bandha"),
    );
    const mudraMaha = allGlobalLessons.find(
      (l) => l.yogaSubModule === "MUDRA" && l.slug.includes("maha-mudra"),
    );
    const meditationDhyana = allGlobalLessons.find(
      (l) =>
        l.yogaSubModule === "MEDITATION" &&
        l.supervisionLevel !== "IN_PERSON_GURU_ONLY",
    );
    const shatkarmaTheory = allGlobalLessons.find(
      (l) => l.supervisionLevel === "IN_PERSON_GURU_ONLY",
    );
    const calisthenicsFeatured = allGlobalLessons.find(
      (l) => l.discipline === "CALISTHENICS" && (l.stepOrder === 4 || l.stepOrder === 1),
    );

    for (const candidate of [
      asanaBeginner,
      asanaIntermediateSirshasana,
      asanaAdvancedMayurasana,
      pranayamaNadiShodhana,
      bandhaMaha,
      pranayamaKumbhaka,
      mudraMaha,
      meditationDhyana,
      calisthenicsFeatured,
      shatkarmaTheory,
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

      const counterpose = lesson.counterposeSlug
        ? (globalLessonBySlug.get(lesson.counterposeSlug) ?? null)
        : null;
      const complementary = this.parseStringArray(lesson.complementarySlugs)
        .map((slug) => globalLessonBySlug.get(slug))
        .filter(
          (item): item is LessonWithRelations =>
            item !== undefined && item.id !== lesson.id,
        );

      return this.mapLessonDetail(
        lesson,
        siblingSteps,
        emptyProgressMap,
        null,
        counterpose,
        complementary,
        false,
      );
    });

    return {
      studioTitle: FITNESS_STUDIO_TITLE,
      disciplineCounts,
      hierarchySummary,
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
          prerequisitePath: {
            select: PREREQ_PATH_SELECT,
          },
          lessons: {
            where: visibilityWhere,
            include: LESSON_RELATION_INCLUDE,
            orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
          },
        },
        orderBy: [{ stageNumber: "asc" }, { createdAt: "asc" }],
      }),
      this.db.fitnessLesson.findMany({
        where: visibilityWhere,
        include: LESSON_RELATION_INCLUDE,
        orderBy: [
          { path: { stageNumber: "asc" } },
          { stepOrder: "asc" },
          { createdAt: "asc" },
        ],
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

    const mappedPaths = paths.map((path) =>
      this.mapPathSummary(path, progressMap, true),
    );
    const disciplineCounts = this.computeDisciplineCounts(standaloneOrAllLessons);
    const hierarchySummary = this.computeHierarchySummary(
      paths,
      standaloneOrAllLessons,
      progressMap,
    );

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

    // Build Continue Practicing shelf: recent IN_PROGRESS lessons first, then unlocked foundational steps
    const lessonById = new Map(standaloneOrAllLessons.map((l) => [l.id, l]));
    const continueCandidates: LessonWithRelations[] = [];

    for (const progress of scopedProgressRows) {
      if (progress.status === "IN_PROGRESS") {
        const found = lessonById.get(progress.lessonId);
        if (found && found.supervisionLevel !== "IN_PERSON_GURU_ONLY") {
          continueCandidates.push(found);
        }
      }
    }

    if (continueCandidates.length < 4) {
      for (const lesson of standaloneOrAllLessons) {
        const status = progressMap.get(lesson.id)?.status ?? "NOT_STARTED";
        const isLocked = this.computeIsPrerequisiteLocked(lesson, progressMap, true);
        if (
          status !== "MASTERED" &&
          !isLocked &&
          lesson.supervisionLevel !== "IN_PERSON_GURU_ONLY" &&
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
      hierarchySummary,
      continuePracticing: continueCandidates
        .slice(0, 4)
        .map((lesson) => this.mapLessonCard(lesson, progressMap, true)),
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
        ...(query.yogaSubModule ? [{ yogaSubModule: query.yogaSubModule }] : []),
        ...(query.difficulty ? [{ difficulty: query.difficulty }] : []),
        ...(query.stageNumber !== undefined ? [{ stageNumber: query.stageNumber }] : []),
        ...(query.style
          ? [{ style: { equals: query.style, mode: "insensitive" as const } }]
          : []),
        ...(query.practiceGroup
          ? [
              {
                lessons: {
                  some: {
                    practiceGroup: {
                      contains: query.practiceGroup,
                      mode: "insensitive" as const,
                    },
                  },
                },
              },
            ]
          : []),
        ...(query.supervisionLevel
          ? [
              {
                lessons: {
                  some: {
                    supervisionLevel: query.supervisionLevel,
                  },
                },
              },
            ]
          : []),
        ...(query.chakra
          ? [
              {
                lessons: {
                  some: {
                    targetChakras: {
                      array_contains: [query.chakra],
                    },
                  },
                },
              },
            ]
          : []),
        ...(searchClause
          ? [
              {
                OR: [
                  { titleEn: { contains: searchClause, mode: "insensitive" as const } },
                  { titleHi: { contains: searchClause, mode: "insensitive" as const } },
                  { descriptionEn: { contains: searchClause, mode: "insensitive" as const } },
                  { descriptionHi: { contains: searchClause, mode: "insensitive" as const } },
                  {
                    pedagogicalFocusEn: {
                      contains: searchClause,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    pedagogicalFocusHi: {
                      contains: searchClause,
                      mode: "insensitive" as const,
                    },
                  },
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
          prerequisitePath: {
            select: PREREQ_PATH_SELECT,
          },
          lessons: {
            where: visibilityWhere,
            include: LESSON_RELATION_INCLUDE,
            orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
          },
        },
        orderBy: [{ stageNumber: "asc" }, { createdAt: "asc" }],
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
      paths: paths.map((path) => this.mapPathSummary(path, progressMap, true)),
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
          prerequisitePath: {
            select: PREREQ_PATH_SELECT,
          },
          lessons: {
            where: visibilityWhere,
            include: LESSON_RELATION_INCLUDE,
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
    return this.mapPathSummary(selected, progressMap, true);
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
        ...(query.yogaSubModule ? [{ yogaSubModule: query.yogaSubModule }] : []),
        ...(query.difficulty ? [{ difficulty: query.difficulty }] : []),
        ...(query.pathId ? [{ pathId: query.pathId }] : []),
        ...(query.stageNumber !== undefined
          ? [{ path: { stageNumber: query.stageNumber } }]
          : []),
        ...(query.practiceGroup
          ? [
              {
                practiceGroup: {
                  contains: query.practiceGroup,
                  mode: "insensitive" as const,
                },
              },
            ]
          : []),
        ...(query.supervisionLevel
          ? [{ supervisionLevel: query.supervisionLevel }]
          : []),
        ...(query.chakra
          ? [{ targetChakras: { array_contains: [query.chakra] } }]
          : []),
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
                  {
                    practiceGroup: {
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
        include: LESSON_RELATION_INCLUDE,
        orderBy: [
          { path: { stageNumber: "asc" } },
          { stepOrder: "asc" },
          { createdAt: "asc" },
        ],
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
      lessons: lessons.map((lesson) => this.mapLessonCard(lesson, progressMap, true)),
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
      include: LESSON_RELATION_INCLUDE,
    });

    const lesson =
      candidates.find((item) => item.tenantId === principal.tenantId) ?? candidates[0];

    if (!lesson) {
      throw new NotFoundException({
        code: "FITNESS_LESSON_NOT_FOUND",
        message: `Fitness lesson '${idOrSlug}' was not found`,
      });
    }

    const complementarySlugs = this.parseStringArray(lesson.complementarySlugs);
    const relatedSlugs = Array.from(
      new Set(
        [lesson.counterposeSlug, ...complementarySlugs].filter(
          (slug): slug is string => Boolean(slug && slug.trim().length > 0),
        ),
      ),
    );

    const [siblingSteps, dependentLessons, relatedCandidates, progressRows] =
      await Promise.all([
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
        relatedSlugs.length > 0
          ? this.db.fitnessLesson.findMany({
              where: {
                AND: [visibilityWhere, { slug: { in: relatedSlugs } }],
              },
              include: LESSON_RELATION_INCLUDE,
            })
          : Promise.resolve([]),
        this.db.fitnessLessonProgress.findMany({
          where: {
            tenantId: principal.tenantId,
            userId: principal.userId,
          },
        }),
      ]);

    const relatedBySlug = new Map<string, LessonWithRelations>();
    for (const candidate of relatedCandidates) {
      const existing = relatedBySlug.get(candidate.slug);
      if (!existing || candidate.tenantId === principal.tenantId) {
        relatedBySlug.set(candidate.slug, candidate);
      }
    }

    const counterpose = lesson.counterposeSlug
      ? (relatedBySlug.get(lesson.counterposeSlug) ?? null)
      : null;

    const complementaryLessons = complementarySlugs
      .map((slug) => relatedBySlug.get(slug))
      .filter(
        (item): item is LessonWithRelations =>
          item !== undefined && item.id !== lesson.id,
      );

    const progressMap = new Map(progressRows.map((row) => [row.lessonId, row]));
    return this.mapLessonDetail(
      lesson,
      siblingSteps,
      progressMap,
      dependentLessons[0] ?? null,
      counterpose,
      complementaryLessons,
      true,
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
      include: {
        primaryPrerequisite: {
          select: {
            id: true,
            slug: true,
            stepOrder: true,
            titleEn: true,
            titleHi: true,
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException({
        code: "FITNESS_LESSON_NOT_FOUND",
        message: "Target fitness lesson does not exist or is not visible to your workspace",
      });
    }

    const isPassiveResetToNotStarted =
      input.status === "NOT_STARTED" &&
      !input.incrementPractice &&
      input.practiceMinutes === 0;

    // SAFETY RULE 1: Classical Shatkarma theory / invasive techniques requiring in-person Guru
    if (
      lesson.supervisionLevel === "IN_PERSON_GURU_ONLY" &&
      !isPassiveResetToNotStarted
    ) {
      throw new BadRequestException({
        code: "SUPERVISION_REQUIRED_THEORY_ONLY",
        message: `"${lesson.titleEn}" is presented strictly for theoretical and educational study. Invasive classical Shatkarmas require qualified in-person Guru supervision and cannot be logged for self-guided practice.`,
        details: {
          lessonId: lesson.id,
          slug: lesson.slug,
          supervisionLevel: lesson.supervisionLevel,
        },
      });
    }

    // SAFETY RULE 2: Hard prerequisite gate (e.g., Maha Bandha before Kumbhaka, Sarvangasana before Sirshasana)
    if (
      lesson.requiresMasteryOfPrerequisite &&
      lesson.primaryPrerequisiteId &&
      !isPassiveResetToNotStarted
    ) {
      const prereqProgress = await this.db.fitnessLessonProgress.findUnique({
        where: {
          tenantId_userId_lessonId: {
            tenantId: principal.tenantId,
            userId: principal.userId,
            lessonId: lesson.primaryPrerequisiteId,
          },
        },
        select: { status: true },
      });

      if (!prereqProgress || prereqProgress.status !== "MASTERED") {
        const prereqTitle =
          lesson.primaryPrerequisite?.titleEn ?? "the required prerequisite lesson";
        throw new ForbiddenException({
          code: "PREREQUISITE_BANDHA_OR_POSE_NOT_MASTERED",
          message: `Prerequisite mastery required: you must master "${prereqTitle}" before logging active practice or mastery on "${lesson.titleEn}".`,
          details: {
            lessonId: lesson.id,
            prerequisiteLessonId: lesson.primaryPrerequisiteId,
            prerequisiteSlug: lesson.primaryPrerequisite?.slug ?? null,
            prerequisiteTitleEn: prereqTitle,
          },
        });
      }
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
    const hierarchy = this.assertHierarchyInvariant(input.discipline, input.yogaSubModule);

    await this.validatePathPrerequisiteReference(
      principal.tenantId,
      input.prerequisitePathId ?? null,
    );

    const slug = await this.resolveUniquePathSlug(
      principal.tenantId,
      input.slug,
      input.titleEn,
    );

    const created = await this.db.fitnessPath.create({
      data: {
        tenantId: principal.tenantId,
        stageNumber: input.stageNumber,
        prerequisitePathId: input.prerequisitePathId ?? null,
        slug,
        discipline: input.discipline,
        yogaSubModule: hierarchy,
        style: input.style,
        difficulty: input.difficulty,
        titleEn: input.titleEn,
        titleHi: input.titleHi,
        descriptionEn: input.descriptionEn,
        descriptionHi: input.descriptionHi,
        pedagogicalFocusEn: input.pedagogicalFocusEn ?? null,
        pedagogicalFocusHi: input.pedagogicalFocusHi ?? null,
        coverImageUrl: input.coverImageUrl ?? null,
        estimatedWeeks: input.estimatedWeeks,
        isPublished: input.isPublished,
      },
      include: {
        prerequisitePath: {
          select: PREREQ_PATH_SELECT,
        },
        lessons: {
          include: LESSON_RELATION_INCLUDE,
          orderBy: [{ stepOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    return this.mapPathSummary(created, new Map(), true);
  }

  async adminUpdatePath(
    principal: AuthenticatedRequestUser,
    pathId: string,
    input: ParsedAdminUpdateFitnessPathRequest,
  ): Promise<FitnessPathSummary> {
    const existing = await this.assertMutableTenantPath(principal.tenantId, pathId);

    const nextDiscipline = input.discipline ?? existing.discipline;
    const nextYogaSubModule = this.assertHierarchyInvariant(
      nextDiscipline,
      input.yogaSubModule !== undefined ? input.yogaSubModule : existing.yogaSubModule,
    );

    const nextPrereqPathId =
      input.prerequisitePathId !== undefined
        ? input.prerequisitePathId
        : existing.prerequisitePathId;

    if (nextPrereqPathId && nextPrereqPathId === existing.id) {
      throw new BadRequestException({
        code: "INVALID_PREREQUISITE_CYCLE",
        message: "A curriculum path cannot reference itself as its prerequisite stage",
      });
    }

    await this.validatePathPrerequisiteReference(principal.tenantId, nextPrereqPathId);

    const slug =
      input.slug !== undefined
        ? await this.resolveUniquePathSlug(
            principal.tenantId,
            input.slug,
            input.titleEn ?? existing.titleEn,
            existing.id,
          )
        : existing.slug;

    const hierarchyChanged =
      existing.discipline !== nextDiscipline || existing.yogaSubModule !== nextYogaSubModule;
    if (hierarchyChanged) {
      await this.db.fitnessLesson.updateMany({
        where: {
          tenantId: principal.tenantId,
          pathId: existing.id,
        },
        data: {
          discipline: nextDiscipline,
          yogaSubModule: nextYogaSubModule,
        },
      });
    }

    const updated = await this.db.fitnessPath.update({
      where: { id: existing.id },
      data: {
        slug,
        ...(input.stageNumber !== undefined ? { stageNumber: input.stageNumber } : {}),
        ...(input.prerequisitePathId !== undefined
          ? { prerequisitePathId: input.prerequisitePathId }
          : {}),
        ...(input.discipline !== undefined ? { discipline: input.discipline } : {}),
        yogaSubModule: nextYogaSubModule,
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
        ...(input.pedagogicalFocusEn !== undefined
          ? { pedagogicalFocusEn: input.pedagogicalFocusEn }
          : {}),
        ...(input.pedagogicalFocusHi !== undefined
          ? { pedagogicalFocusHi: input.pedagogicalFocusHi }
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
        prerequisitePath: {
          select: PREREQ_PATH_SELECT,
        },
        lessons: {
          include: LESSON_RELATION_INCLUDE,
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
      true,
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
    const hierarchy = this.assertHierarchyInvariant(input.discipline, input.yogaSubModule);

    await this.validateLessonReferences(
      principal.tenantId,
      input.pathId ?? null,
      input.primaryPrerequisiteId ?? null,
    );
    await this.assertLessonMatchesPathHierarchy(
      principal.tenantId,
      input.pathId ?? null,
      input.discipline,
      hierarchy,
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
        requiresMasteryOfPrerequisite: input.requiresMasteryOfPrerequisite,
        stepOrder: input.stepOrder,
        slug,
        discipline: input.discipline,
        yogaSubModule: hierarchy,
        style: input.style,
        category: input.category,
        practiceGroup: input.practiceGroup,
        difficulty: input.difficulty,
        supervisionLevel: input.supervisionLevel,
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
        targetChakras: input.targetChakras,
        contraindicationsEn: input.contraindicationsEn,
        contraindicationsHi: input.contraindicationsHi,
        counterposeSlug: input.counterposeSlug ?? null,
        complementarySlugs: input.complementarySlugs,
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

    const nextDiscipline = input.discipline ?? existing.discipline;
    const nextYogaSubModule = this.assertHierarchyInvariant(
      nextDiscipline,
      input.yogaSubModule !== undefined ? input.yogaSubModule : existing.yogaSubModule,
    );
    await this.assertLessonMatchesPathHierarchy(
      principal.tenantId,
      nextPathId,
      nextDiscipline,
      nextYogaSubModule,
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
        ...(input.requiresMasteryOfPrerequisite !== undefined
          ? { requiresMasteryOfPrerequisite: input.requiresMasteryOfPrerequisite }
          : {}),
        ...(input.stepOrder !== undefined ? { stepOrder: input.stepOrder } : {}),
        ...(input.discipline !== undefined ? { discipline: input.discipline } : {}),
        yogaSubModule: nextYogaSubModule,
        ...(input.style !== undefined ? { style: input.style } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.practiceGroup !== undefined
          ? { practiceGroup: input.practiceGroup }
          : {}),
        ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
        ...(input.supervisionLevel !== undefined
          ? { supervisionLevel: input.supervisionLevel }
          : {}),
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
        ...(input.targetChakras !== undefined
          ? { targetChakras: input.targetChakras }
          : {}),
        ...(input.contraindicationsEn !== undefined
          ? { contraindicationsEn: input.contraindicationsEn }
          : {}),
        ...(input.contraindicationsHi !== undefined
          ? { contraindicationsHi: input.contraindicationsHi }
          : {}),
        ...(input.counterposeSlug !== undefined
          ? { counterposeSlug: input.counterposeSlug }
          : {}),
        ...(input.complementarySlugs !== undefined
          ? { complementarySlugs: input.complementarySlugs }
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

  private async validatePathPrerequisiteReference(
    tenantId: string,
    prerequisitePathId: string | null,
  ): Promise<void> {
    if (!prerequisitePathId) {
      return;
    }

    const validPath = await this.db.fitnessPath.findFirst({
      where: {
        id: prerequisitePathId,
        OR: [{ tenantId: null }, { tenantId }],
      },
      select: { id: true },
    });

    if (!validPath) {
      throw new NotFoundException({
        code: "PREREQUISITE_PATH_NOT_FOUND",
        message:
          "Referenced prerequisite stage path does not exist in global or tenant scope",
      });
    }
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
    };
    for (const lesson of lessons) {
      counts[lesson.discipline] += 1;
    }
    return counts;
  }

  /**
   * Enforces the hierarchy invariant on the fully merged (persisted + incoming) state:
   * - YOGA          → yogaSubModule REQUIRED
   * - CALISTHENICS  → yogaSubModule normalized to NULL
   */
  private assertHierarchyInvariant(
    discipline: FitnessDiscipline,
    yogaSubModule: YogaSubModule | null | undefined,
  ): YogaSubModule | null {
    const result = normalizeFitnessHierarchy(discipline, yogaSubModule);
    if (!result.ok) {
      throw new BadRequestException({
        code: "INVALID_FITNESS_HIERARCHY",
        message: result.reason,
        details: { discipline, yogaSubModule: yogaSubModule ?? null },
      });
    }
    return result.yogaSubModule;
  }

  /** A lesson attached to a program must live in the same discipline / Yoga branch as that program. */
  private async assertLessonMatchesPathHierarchy(
    tenantId: string,
    pathId: string | null,
    discipline: FitnessDiscipline,
    yogaSubModule: YogaSubModule | null,
  ): Promise<void> {
    if (!pathId) {
      return;
    }
    const path = await this.db.fitnessPath.findFirst({
      where: { id: pathId, OR: [{ tenantId: null }, { tenantId }] },
      select: { discipline: true, yogaSubModule: true, titleEn: true },
    });
    if (!path) {
      return;
    }
    if (path.discipline !== discipline || path.yogaSubModule !== yogaSubModule) {
      throw new BadRequestException({
        code: "LESSON_PATH_HIERARCHY_MISMATCH",
        message: `Lesson hierarchy (${discipline}${yogaSubModule ? ` → ${yogaSubModule}` : ""}) must match its program "${path.titleEn}" (${path.discipline}${path.yogaSubModule ? ` → ${path.yogaSubModule}` : ""}).`,
        details: {
          lessonDiscipline: discipline,
          lessonYogaSubModule: yogaSubModule,
          pathDiscipline: path.discipline,
          pathYogaSubModule: path.yogaSubModule,
        },
      });
    }
  }

  /**
   * Builds the Fitness → {YOGA → {ASANA → stages, PRANAYAMA, BANDHA, MUDRA, MEDITATION}, CALISTHENICS}
   * hierarchy summary with lesson/path counts and (optionally) user mastery progress.
   */
  private computeHierarchySummary(
    paths: readonly HierarchyPathLike[],
    lessons: readonly HierarchyLessonLike[],
    progressMap: Map<string, FitnessLessonProgress>,
  ): FitnessHierarchySummary {
    const build = (
      pathFilter: (p: HierarchyPathLike) => boolean,
      lessonFilter: (l: HierarchyLessonLike) => boolean,
    ): FitnessHierarchyNodeStats => {
      const scopedLessons = lessons.filter(lessonFilter);
      let masteredCount = 0;
      let inProgressCount = 0;
      for (const lesson of scopedLessons) {
        const status = progressMap.get(lesson.id)?.status;
        if (status === "MASTERED") {
          masteredCount += 1;
        } else if (status === "IN_PROGRESS") {
          inProgressCount += 1;
        }
      }
      const lessonCount = scopedLessons.length;
      return {
        pathCount: paths.filter(pathFilter).length,
        lessonCount,
        masteredCount,
        inProgressCount,
        completionPercent:
          lessonCount > 0 ? Math.round((masteredCount / lessonCount) * 100) : 0,
      };
    };

    const stagesFor = (
      matches: (item: { discipline: FitnessDiscipline; yogaSubModule: YogaSubModule | null }) => boolean,
    ) => ({
      BEGINNER: build(
        (p) => matches(p) && p.difficulty === "BEGINNER",
        (l) => matches(l) && l.difficulty === "BEGINNER",
      ),
      INTERMEDIATE: build(
        (p) => matches(p) && p.difficulty === "INTERMEDIATE",
        (l) => matches(l) && l.difficulty === "INTERMEDIATE",
      ),
      ADVANCED: build(
        (p) => matches(p) && p.difficulty === "ADVANCED",
        (l) => matches(l) && l.difficulty === "ADVANCED",
      ),
    });

    const isYoga = (item: { discipline: FitnessDiscipline }) => item.discipline === "YOGA";
    const isBranch =
      (branch: YogaSubModule) =>
      (item: { discipline: FitnessDiscipline; yogaSubModule: YogaSubModule | null }) =>
        item.discipline === "YOGA" && item.yogaSubModule === branch;
    const isCalisthenics = (item: { discipline: FitnessDiscipline }) =>
      item.discipline === "CALISTHENICS";

    return {
      totals: build(
        () => true,
        () => true,
      ),
      YOGA: {
        ...build(isYoga, isYoga),
        subModules: {
          ASANA: {
            ...build(isBranch("ASANA"), isBranch("ASANA")),
            stages: stagesFor(isBranch("ASANA")),
          },
          PRANAYAMA: build(isBranch("PRANAYAMA"), isBranch("PRANAYAMA")),
          BANDHA: build(isBranch("BANDHA"), isBranch("BANDHA")),
          MUDRA: build(isBranch("MUDRA"), isBranch("MUDRA")),
          MEDITATION: build(isBranch("MEDITATION"), isBranch("MEDITATION")),
        },
      },
      CALISTHENICS: {
        ...build(isCalisthenics, isCalisthenics),
        stages: stagesFor(isCalisthenics),
      },
    };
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

  private computeIsPrerequisiteLocked(
    lesson: FitnessLesson,
    progressMap: Map<string, FitnessLessonProgress>,
    isAuthenticated: boolean,
  ): boolean {
    if (!isAuthenticated) {
      return false;
    }
    if (!lesson.requiresMasteryOfPrerequisite || !lesson.primaryPrerequisiteId) {
      return false;
    }
    const prereqProgress = progressMap.get(lesson.primaryPrerequisiteId);
    return !prereqProgress || prereqProgress.status !== "MASTERED";
  }

  private mapPathSummary(
    path: PathWithLessons,
    progressMap: Map<string, FitnessLessonProgress>,
    isAuthenticated: boolean,
  ): FitnessPathSummary {
    const steps = path.lessons.map((lesson) =>
      this.mapLessonCard(lesson, progressMap, isAuthenticated),
    );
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
      stageNumber: path.stageNumber,
      prerequisitePathId: path.prerequisitePathId,
      prerequisitePathSlug: path.prerequisitePath?.slug ?? null,
      prerequisitePathTitleEn: path.prerequisitePath?.titleEn ?? null,
      prerequisitePathTitleHi: path.prerequisitePath?.titleHi ?? null,
      slug: path.slug,
      discipline: path.discipline,
      yogaSubModule: path.discipline === "CALISTHENICS" ? null : path.yogaSubModule,
      style: path.style,
      difficulty: path.difficulty,
      titleEn: path.titleEn,
      titleHi: path.titleHi,
      descriptionEn: path.descriptionEn,
      descriptionHi: path.descriptionHi,
      pedagogicalFocusEn: path.pedagogicalFocusEn,
      pedagogicalFocusHi: path.pedagogicalFocusHi,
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
      yogaSubModule: lesson.discipline === "CALISTHENICS" ? null : lesson.yogaSubModule,
      style: lesson.style,
      category: lesson.category,
      practiceGroup: lesson.practiceGroup,
      difficulty: lesson.difficulty,
      supervisionLevel: lesson.supervisionLevel,
      durationMinutes: lesson.durationMinutes,
      sanskritOrAltName: lesson.sanskritOrAltName,
      titleEn: lesson.titleEn,
      titleHi: lesson.titleHi,
      masteryStatus: progress?.status ?? "NOT_STARTED",
    };
  }

  private mapRelatedLessonSummary(
    lesson: LessonWithRelations,
    progressMap: Map<string, FitnessLessonProgress>,
  ): FitnessRelatedLessonSummary {
    const progress = progressMap.get(lesson.id);
    return {
      id: lesson.id,
      slug: lesson.slug,
      stepOrder: lesson.stepOrder,
      stageNumber: lesson.path?.stageNumber ?? null,
      discipline: lesson.discipline,
      yogaSubModule: lesson.discipline === "CALISTHENICS" ? null : lesson.yogaSubModule,
      style: lesson.style,
      category: lesson.category,
      practiceGroup: lesson.practiceGroup,
      difficulty: lesson.difficulty,
      supervisionLevel: lesson.supervisionLevel,
      durationMinutes: lesson.durationMinutes,
      sanskritOrAltName: lesson.sanskritOrAltName,
      titleEn: lesson.titleEn,
      titleHi: lesson.titleHi,
      subtitleEn: lesson.subtitleEn,
      subtitleHi: lesson.subtitleHi,
      youtubeVideoId: lesson.youtubeVideoId,
      masteryStatus: progress?.status ?? "NOT_STARTED",
    };
  }

  private mapLessonCard(
    lesson: LessonWithRelations,
    progressMap: Map<string, FitnessLessonProgress>,
    isAuthenticated: boolean,
  ): FitnessLessonCard {
    const progressRow = progressMap.get(lesson.id);
    return {
      id: lesson.id,
      tenantId: lesson.tenantId,
      isGlobal: lesson.tenantId === null,
      pathId: lesson.pathId,
      pathStageNumber: lesson.path?.stageNumber ?? null,
      pathSlug: lesson.path?.slug ?? null,
      pathTitleEn: lesson.path?.titleEn ?? null,
      pathTitleHi: lesson.path?.titleHi ?? null,
      primaryPrerequisiteId: lesson.primaryPrerequisiteId,
      primaryPrerequisite: lesson.primaryPrerequisite
        ? this.mapStepNode(lesson.primaryPrerequisite, progressMap)
        : null,
      requiresMasteryOfPrerequisite: lesson.requiresMasteryOfPrerequisite,
      isPrerequisiteLocked: this.computeIsPrerequisiteLocked(
        lesson,
        progressMap,
        isAuthenticated,
      ),
      stepOrder: lesson.stepOrder,
      slug: lesson.slug,
      discipline: lesson.discipline,
      yogaSubModule: lesson.discipline === "CALISTHENICS" ? null : lesson.yogaSubModule,
      style: lesson.style,
      category: lesson.category,
      practiceGroup: lesson.practiceGroup,
      difficulty: lesson.difficulty,
      supervisionLevel: lesson.supervisionLevel,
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
      targetChakras: this.parseChakraArray(lesson.targetChakras),
      contraindicationsEn: this.parseStringArray(lesson.contraindicationsEn),
      contraindicationsHi: this.parseStringArray(lesson.contraindicationsHi),
      counterposeSlug: lesson.counterposeSlug,
      complementarySlugs: this.parseStringArray(lesson.complementarySlugs),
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
    counterpose: LessonWithRelations | null = null,
    complementaryLessons: readonly LessonWithRelations[] = [],
    isAuthenticated = true,
  ): FitnessLessonDetail {
    const card = this.mapLessonCard(lesson, progressMap, isAuthenticated);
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
      counterpose: counterpose
        ? this.mapRelatedLessonSummary(counterpose, progressMap)
        : null,
      complementaryLessons: complementaryLessons.map((item) =>
        this.mapRelatedLessonSummary(item, progressMap),
      ),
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

  private parseChakraArray(raw: Prisma.JsonValue): CanonicalChakraKey[] {
    if (!Array.isArray(raw)) {
      return [];
    }
    const result: CanonicalChakraKey[] = [];
    for (const item of raw) {
      const parsed = CanonicalChakraKeySchema.safeParse(item);
      if (parsed.success && !result.includes(parsed.data)) {
        result.push(parsed.data);
      }
    }
    return result;
  }

  private parseStringArray(raw: Prisma.JsonValue): string[] {
    if (!Array.isArray(raw)) {
      return [];
    }
    const result: string[] = [];
    for (const item of raw) {
      if (typeof item === "string") {
        const trimmed = item.trim();
        if (trimmed.length > 0 && !result.includes(trimmed)) {
          result.push(trimmed);
        }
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
