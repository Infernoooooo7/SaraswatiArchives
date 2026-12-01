"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { updateProfile } from "@/actions/moderation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { authClient } from "@/lib/auth-client";
import { initials } from "@/lib/text";
import { uploadFile, validateFile } from "@/lib/upload-client";

export function SettingsForm({
  user,
}: {
  user: { id: string; name: string; email: string; image: string | null; bio: string };
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [image, setImage] = useState<string | null>(user.image);
  const [uploading, setUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isChanging, startChanging] = useTransition();

  const onAvatar = async (file: File) => {
    const problem = validateFile(file, "image");
    if (problem) return void toast.error(problem);
    setUploading(true);
    try {
      const uploaded = await uploadFile(file, { kind: "image", userId: user.id, folder: "avatars" });
      setImage(uploaded.url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateProfile({ name, bio: bio || null, image });
      if (!res.ok) return void toast.error(res.error);
      toast.success("Profile saved.");
      router.refresh();
    });
  };

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault();
    startChanging(async () => {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (error) return void toast.error(error.message ?? "Couldn't change your password.");
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password changed. Other devices were signed out.");
    });
  };

  return (
    <div className="flex flex-col gap-10">
      <form onSubmit={save} className="bg-card flex flex-col gap-6 rounded-xl border p-6">
        <div className="flex items-center gap-5">
          <Avatar className="size-20">
            {image ? <AvatarImage src={image} alt="" /> : null}
            <AvatarFallback className="text-xl">{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onAvatar(f);
                e.target.value = "";
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? <LoaderCircle className="size-4 animate-spin" /> : null}
              Change photo
            </Button>
            {image ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setImage(null)}>
                Remove
              </Button>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" value={name} maxLength={80} required onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="bio">About you</Label>
          <Textarea
            id="bio"
            value={bio}
            maxLength={500}
            rows={4}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Where you're from, the traditions you grew up with, the people whose stories you share."
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={user.email} disabled />
        </div>
        <Button type="submit" className="self-start" disabled={isPending || uploading}>
          {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
          Save profile
        </Button>
      </form>

      <Separator />

      <form onSubmit={changePassword} className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-semibold">Change password</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="current-password">Current password</Label>
          <Input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" variant="outline" className="self-start" disabled={isChanging}>
          {isChanging ? <LoaderCircle className="size-4 animate-spin" /> : null}
          Change password
        </Button>
      </form>
    </div>
  );
}
