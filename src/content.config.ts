import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    link: z.string(),
    github: z.string(),
    image: z.string(),
    order: z.number(),
    tags: z.array(z.string()),
    tagline: z.string().optional(),
    draft: z.boolean().optional(),
    gallery: z.array(
      z.object({
        image: z.string(),
        alt: z.string(),
        caption: z.string(),
      })
    ).optional(),
    metrics: z.array(
      z.object({
        label: z.string(),
        value: z.string(),
      })
    ).optional(),
  }),
});

const proposals = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/proposals" }),
  schema: z.object({
    company: z.string().min(1),
    role: z.string().min(1),
    projects: z.array(z.string()),
    skills: z.array(z.string()).optional(),
    date: z.coerce.date(),
  }),
});

export const collections = { projects, proposals };
