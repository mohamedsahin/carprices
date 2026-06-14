import { redirect } from "next/navigation";

// The static prototype browse demo is superseded by the real, DB-backed listing.
export default function BrowsePage() {
  redirect("/search-cars");
}
