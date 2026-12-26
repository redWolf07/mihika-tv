
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Linking,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from "react-native";

import { VideoView, useVideoPlayer } from "expo-video";

type Clip = {
  id: string;
  title: string;
  streamUrl: string;
  sourcePage: string;
  creator: string;
  license: string;
  licenseUrl: string;
  category: string;
  mime: string;
};

const API = "https://commons.wikimedia.org/w/api.php";

const CATEGORIES = [
  { label: "Wildlife", category: "Videos of animals" },
  { label: "Pets", category: "Videos of dogs" },
  { label: "Nature", category: "Videos of nature" }
];

const HEIGHT = Dimensions.get("window").height;

function cleanHtml(value: string) {
  return (value || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();
}

async function loadCategory(category: string): Promise<Clip[]> {
  const params = new URLSearchParams({
    action: "query",
    generator: "categorymembers",
    gcmtitle: `Category:${category}`,
    gcmtype: "file",
    gcmlimit: "50",
    prop: "imageinfo",
    iiprop: "url|extmetadata|mime|size",
    format: "json",
    origin: "*"
  });

  const response = await fetch(`${API}?${params.toString()}`, {
  headers: {
    "User-Agent": "MihikaTV/0.4 (Personal family video app; contact: satyakighosh07@gmail.com)",
    "Accept": "application/json"
  }
});

if (!response.ok) {
  const details = await response.text();
  throw new Error(
    `Wikimedia HTTP ${response.status}: ${details.slice(0, 400)}`
  );
}

const json = await response.json();

  if (json.error) {
    throw new Error(json.error.info || json.error.code);
  }

  const pages = Object.values(
    json.query?.pages || {}
  ) as any[];

  return pages.flatMap(page => {
    const info = page.imageinfo?.[0];

    if (!info?.url || !String(info.mime || "").startsWith("video/")) {
      return [];
    }

    const meta = info.extmetadata || {};

    const license = cleanHtml(
      meta.LicenseShortName?.value || ""
    );

    const licenseUrl = cleanHtml(
      meta.LicenseUrl?.value || ""
    );

    const creator = cleanHtml(
      meta.Artist?.value ||
      meta.Credit?.value ||
      "Creator not stated"
    );

    const title = cleanHtml(
      page.title
        .replace(/^File:/, "")
        .replace(/\.[^.]+$/, "")
        .replace(/_/g, " ")
    );

    const sourcePage =
      info.descriptionurl ||
      `https://commons.wikimedia.org/wiki/${encodeURIComponent(
        page.title.replace(/ /g, "_")
      )}`;

    // Require licence and creator information.
    if (!license || !licenseUrl || !info.url) {
      return [];
    }

    return [{
      id: page.pageid.toString(),
      title,
      streamUrl: info.url,
      sourcePage,
      creator,
      license,
      licenseUrl,
      category,
      mime: info.mime
    }];
  });
}

function Reel({
  clip,
  active
}: {
  clip: Clip;
  active: boolean;
}) {
  const player = useVideoPlayer(clip.streamUrl, p => {
    p.loop = true;
    p.muted = false;
  });

  useEffect(() => {
    if (active) {
      player.play();
    } else {
      player.pause();
    }

    return () => player.pause();
  }, [active, player]);

  return (
    <View style={styles.reel}>
      <VideoView
        style={StyleSheet.absoluteFill}
        player={player}
        contentFit="contain"
        nativeControls={false}
        allowsFullscreen={false}
        allowsPictureInPicture={false}
      />

      <View pointerEvents="box-none" style={styles.overlay}>
        <View style={styles.top}>
          <Text style={styles.logo}>🐼 Mihika TV</Text>
          <Text style={styles.tag}>{clip.category}</Text>
        </View>

        <View style={styles.bottom}>
          <Text numberOfLines={2} style={styles.title}>
            {clip.title}
          </Text>

          <Text style={styles.credit}>
            Creator: {clip.creator}
          </Text>

          <Text style={styles.credit}>
            Licence: {clip.license}
          </Text>

          <Pressable onPress={() => Linking.openURL(clip.sourcePage)}>
            <Text style={styles.link}>
              View source and licence ↗
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function App() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const [message, setMessage] = useState(
    "Finding freely licensed animal videos…"
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setMessage("Finding freely licensed videos…");

    try {
      // Fetch all three categories.
      const results = await Promise.allSettled(
        CATEGORIES.map(c => loadCategory(c.category))
      );

      const errors = results
        .filter(
          (r): r is PromiseRejectedResult =>
            r.status === "rejected"
        )
        .map(r => String(r.reason));

      const batches = results
        .filter(
          (r): r is PromiseFulfilledResult<Clip[]> =>
            r.status === "fulfilled"
        )
        .map(r => r.value);

      // Remove duplicate files.
      const merged = Array.from(
        new Map(
          batches.flat().map(x => [x.id, x])
        ).values()
      );

      if (!merged.length && errors.length) {
        throw new Error(errors.join(" | "));
      }

      if (!merged.length) {
        setClips([]);
        setMessage(
          "No suitable licensed video clips were found in these categories yet."
        );
      } else {
        // Shuffle the videos.
        const shuffled = [...merged].sort(
          () => Math.random() - 0.5
        );

        setClips(shuffled);
        setIndex(0);
      }

    } catch (error) {
      console.error("Mihika TV catalogue error:", error);

      setClips([]);

      setMessage(
        `Catalogue error: ${
          error instanceof Error
            ? error.message
            : String(error)
        }`
      );

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <StatusBar hidden />

        <ActivityIndicator color="#fff" size="large" />

        <Text style={styles.message}>
          {message}
        </Text>
      </SafeAreaView>
    );
  }

  if (!clips.length) {
    return (
      <SafeAreaView style={styles.center}>
        <StatusBar hidden />

        <Text style={styles.logo}>🐼 Mihika TV</Text>

        <Text style={styles.message}>
          {message}
        </Text>

        <Pressable
          style={styles.button}
          onPress={refresh}
        >
          <Text style={styles.buttonText}>
            Try again
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar hidden />

      <FlatList
        data={clips}
        keyExtractor={item => item.id}
        renderItem={({ item, index: itemIndex }) => (
          <Reel
            clip={item}
            active={itemIndex === index}
          />
        )}
        pagingEnabled
        snapToInterval={HEIGHT}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        getItemLayout={(_, i) => ({
          length: HEIGHT,
          offset: HEIGHT * i,
          index: i
        })}
        onMomentumScrollEnd={e => {
          const nextIndex = Math.round(
            e.nativeEvent.contentOffset.y / HEIGHT
          );

          setIndex(
            Math.max(
              0,
              Math.min(nextIndex, clips.length - 1)
            )
          );
        }}
        initialNumToRender={2}
        windowSize={3}
      />

      <Pressable
        style={styles.refresh}
        onPress={refresh}
      >
        <Text style={styles.refreshText}>
          ↻ Refresh feed
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#07131C"
  },

  center: {
    flex: 1,
    backgroundColor: "#142A38",
    alignItems: "center",
    justifyContent: "center",
    padding: 28
  },

  reel: {
    height: HEIGHT,
    width: "100%",
    backgroundColor: "#07131C",
    overflow: "hidden"
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "space-between",
    paddingTop: 26,
    paddingBottom: 48,
    paddingHorizontal: 18
  },

  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },

  logo: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
    textShadowColor: "#000",
    textShadowRadius: 8
  },

  tag: {
    color: "#fff",
    backgroundColor: "rgba(0,0,0,0.58)",
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 18,
    overflow: "hidden"
  },

  bottom: {
    gap: 5,
    paddingRight: 24
  },

  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "800",
    textShadowColor: "#000",
    textShadowRadius: 8
  },

  credit: {
    color: "#fff",
    fontSize: 11,
    textShadowColor: "#000",
    textShadowRadius: 6
  },

  link: {
    color: "#BFE6FF",
    fontSize: 12,
    textDecorationLine: "underline",
    marginTop: 3
  },

  message: {
    color: "#D2E0E8",
    textAlign: "center",
    marginTop: 18,
    lineHeight: 22
  },

  button: {
    marginTop: 24,
    backgroundColor: "#31566A",
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 24
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700"
  },

  refresh: {
    position: "absolute",
    right: 14,
    top: 62,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 18,
    padding: 8
  },

  refreshText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700"
  }
});
