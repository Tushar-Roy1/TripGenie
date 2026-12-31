
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

export const {
  handlers,
  auth,
  signIn,
  signOut,
} = NextAuth({
  
providers: [
  Google,

  Credentials({
    name: "Credentials",
    credentials: {
      email: {
        label: "Email",
        type: "email",
      },
      password: {
        label: "Password",
        type: "password",
      },
    },

    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) {
        return null;
      }

      await connectDB();

      const email = String(credentials.email)
        .trim()
        .toLowerCase();

      const user = await User.findOne({ email })
        .select("+password");

      if (!user || !user.password) {
        return null;
      }

      const isPasswordValid = await bcrypt.compare(
        String(credentials.password),
        user.password
      );

      if (!isPasswordValid) {
        return null;
      }

      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        image: user.image || null,
      };
    },
  }),
],


  session: {
    strategy: "jwt",
  },

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        try {
          await connectDB();

          await User.findOneAndUpdate(
            { email: user.email?.toLowerCase() },
            {
              $set: {
                name: user.name,
                email: user.email?.toLowerCase(),
                image: user.image,
                provider: "google",
              },
            },
            { upsert: true, new: true }
          );

          return true;
        } catch (error) {
          console.error("MongoDB user save error:", error);
          return false;
        }
      }

      return true;
    },
  },
});
