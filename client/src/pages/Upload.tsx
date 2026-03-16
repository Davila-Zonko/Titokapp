import { useState, useRef } from "react";
import { Upload as UploadIcon, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function Upload() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = trpc.video.upload.useMutation({
    onSuccess: () => {
      setVideoFile(null);
      setTitle("");
      setCaption("");
      navigate("/");
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Please log in to upload videos</p>
      </div>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("video/")) {
      setVideoFile(file);
    }
  };

  const handleUpload = async () => {
    if (!videoFile) return;

    setIsUploading(true);
    try {
      const videoBuffer = await videoFile.arrayBuffer();
      const videoBase64 = Buffer.from(videoBuffer).toString("base64");

      uploadMutation.mutate({
        title: title || undefined,
        caption: caption || undefined,
        videoBase64,
      });
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Upload Video</h1>

        {/* Video upload area */}
        <div
          className="border-2 border-dashed border-border rounded-2xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors mb-8"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {videoFile ? (
            <div className="flex flex-col items-center gap-4">
              <video
                src={URL.createObjectURL(videoFile)}
                className="w-full max-h-64 rounded-lg object-cover"
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setVideoFile(null);
                }}
                className="flex items-center gap-2 text-destructive hover:text-destructive/80"
              >
                <X className="w-4 h-4" />
                Remove video
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <UploadIcon className="w-12 h-12 text-muted-foreground" />
              <div>
                <p className="text-lg font-semibold">Click to upload a video</p>
                <p className="text-sm text-muted-foreground">or drag and drop</p>
              </div>
              <p className="text-xs text-muted-foreground">MP4, WebM, or other video formats (15-60 seconds recommended)</p>
            </div>
          )}
        </div>

        {/* Video details */}
        {videoFile && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2">Title (optional)</label>
              <Input
                type="text"
                placeholder="Add a title to your video"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
              />
              <p className="text-xs text-muted-foreground mt-1">{title.length}/100</p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Caption (optional)</label>
              <Textarea
                placeholder="Add a caption to your video"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={500}
                rows={4}
              />
              <p className="text-xs text-muted-foreground mt-1">{caption.length}/500</p>
            </div>

            <div className="flex gap-4">
              <Button
                onClick={() => setVideoFile(null)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={isUploading}
                className="flex-1"
              >
                {isUploading ? "Uploading..." : "Upload Video"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
