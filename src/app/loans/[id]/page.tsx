import { loans } from "@/src/components/loans/data";
import { LoanDetailScreen } from "@/src/components/loans/detail/LoanDetailScreen";

/** Allow any live vamgard.org loan slug, not only the offline demo ids. */
export const dynamicParams = true;
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return loans.map((l) => ({ id: l.id }));
}

export default async function LoanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fallbackLoan = loans.find((l) => l.id === id);
  return <LoanDetailScreen loanId={id} fallbackLoan={fallbackLoan} />;
}
