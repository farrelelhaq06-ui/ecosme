import { redirect } from "next/navigation";

export default async function BankPipelineDetailRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/bank/applications?focus=${encodeURIComponent(id)}`);
}
