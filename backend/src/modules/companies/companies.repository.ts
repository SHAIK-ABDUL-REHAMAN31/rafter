import { Prisma, type PrismaClient } from "@prisma/client";
import { Errors } from "../../utils/errors";
import type {
  CompanyRecord,
  CompanyRepository,
  CreateCompanyInput,
  UpdateCompanyInput,
} from "./companies.types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class PrismaCompanyRepository implements CompanyRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createCompany(ownerId: string, input: CreateCompanyInput): Promise<CompanyRecord> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const company = await tx.company.create({
          data: {
            name: input.name,
            slug: input.slug,
            description: input.description ?? "",
            logoKey: input.logoKey ?? null,
            websiteUrl: input.websiteUrl ?? null,
            createdBy: ownerId,
          },
        });

        await tx.companyMember.create({
          data: {
            companyId: company.id,
            userId: ownerId,
            role: "ADMIN",
          },
        });

        return company;
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw Errors.conflict("A company with that slug already exists");
      }
      throw err;
    }
  }

  async findByIdentifier(companyIdOrSlug: string): Promise<CompanyRecord | null> {
    if (UUID_REGEX.test(companyIdOrSlug)) {
      const byId = await this.prisma.company.findUnique({ where: { id: companyIdOrSlug } });
      if (byId) return byId;
    }
    return this.prisma.company.findUnique({
      where: { slug: companyIdOrSlug.toLowerCase() },
    });
  }

  async updateCompany(companyId: string, input: UpdateCompanyInput): Promise<CompanyRecord> {
    return this.prisma.company.update({
      where: { id: companyId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.logoKey !== undefined ? { logoKey: input.logoKey } : {}),
        ...(input.websiteUrl !== undefined ? { websiteUrl: input.websiteUrl } : {}),
      },
    });
  }

  async isCompanyMember(companyId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.companyMember.findUnique({
      where: { companyId_userId: { companyId, userId } },
      select: { userId: true },
    });
    return Boolean(member);
  }

  async getMemberRole(companyId: string, userId: string): Promise<string | null> {
    const member = await this.prisma.companyMember.findUnique({
      where: { companyId_userId: { companyId, userId } },
      select: { role: true },
    });
    return member?.role ?? null;
  }

  async addMember(companyId: string, userId: string, role: string): Promise<void> {
    await this.prisma.companyMember.upsert({
      where: { companyId_userId: { companyId, userId } },
      create: { companyId, userId, role },
      update: { role },
    });
  }
}
