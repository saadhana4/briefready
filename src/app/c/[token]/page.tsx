import { ClientAnswerForm } from "@/components/ClientAnswerForm";

export const dynamic = "force-dynamic";

export default async function ClientAnswerPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ClientAnswerForm token={token} />;
}
