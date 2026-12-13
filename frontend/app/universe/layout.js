export { default } from "@/components/layout/ExhibitionLayout";

// The footer reads profile data from Supabase; refresh static universe pages hourly.
export const revalidate = 3600;
