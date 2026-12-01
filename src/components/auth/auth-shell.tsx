import { LotusMark } from "@/components/layout/logo";
import { Motif } from "@/components/story/motif";

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 md:py-20">
      <div className="relative hidden overflow-hidden rounded-2xl md:block">
        <Motif category="tradition" seed="auth" scale={1.4} />
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/60 to-transparent p-8 text-white">
          <LotusMark className="text-haldi size-10" />
          <p className="font-display mt-4 text-2xl leading-snug font-semibold">
            Every story shared here keeps a little of a place alive.
          </p>
        </div>
      </div>
      <div className="flex flex-col justify-center">
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
        <p className="text-muted-foreground mt-2 mb-8">{description}</p>
        {children}
      </div>
    </div>
  );
}
