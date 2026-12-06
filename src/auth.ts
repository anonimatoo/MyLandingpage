import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
const adminMaxAge = 8 * 60 * 60;
const ids = () =>
  new Set(
    (process.env.ADMIN_GITHUB_IDS || "")
      .split(",")
      .map((x) => x.trim())
      .filter((x) => /^\d+$/.test(x)),
  );
export const authReady = () =>
  Boolean(
    (process.env.AUTH_SECRET?.length ?? 0) >= 32 &&
    process.env.AUTH_GITHUB_ID &&
    process.env.AUTH_GITHUB_SECRET &&
    ids().size,
  );
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  session: { strategy: "jwt", maxAge: adminMaxAge },
  pages: { signIn: "/admin", error: "/admin" },
  callbacks: {
    signIn: ({ account }) =>
      account?.provider === "github" && ids().has(account.providerAccountId),
    jwt: ({ token, account }) => {
      if (account?.provider === "github") {
        token.githubId = account.providerAccountId;
        token.authenticatedAt = Math.floor(Date.now() / 1000);
      }
      if (
        typeof token.githubId !== "string" ||
        !ids().has(token.githubId) ||
        typeof token.authenticatedAt !== "number" ||
        Date.now() >= (token.authenticatedAt + adminMaxAge) * 1000
      )
        return null;
      return token;
    },
    session: ({ session, token }) =>
      Object.assign(session, {
        githubId:
          typeof token.githubId === "string" && ids().has(token.githubId)
            ? token.githubId
            : null,
      }),
  },
});
export async function adminIdentity() {
  if (!authReady()) return null;
  try {
    const session = (await auth()) as { githubId?: string | null } | null;
    return session?.githubId ?? null;
  } catch {
    return null;
  }
}
