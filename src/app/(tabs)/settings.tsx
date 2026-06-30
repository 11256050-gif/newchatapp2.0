import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { changePassword, updateProfile } from "../../api/chat";
import { Screen } from "../../components/Screen";
import { commonStyles } from "../../components/styles";
import { UserAvatar } from "../../components/UserAvatar";
import { useAuth } from "../../context/AuthContext";

const MAX_AVATAR_BASE64_LENGTH = 2_500_000;

export default function SettingsScreen() {
  const { user, setUser, signOut } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [birthday, setBirthday] = useState(user?.birthday ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isPickingAvatar, setIsPickingAvatar] = useState(false);

  useEffect(() => {
    setName(user?.name ?? "");
    setBirthday(user?.birthday ?? "");
    setAvatarUrl(user?.avatar_url ?? "");
  }, [user]);

  const onPickAvatar = async () => {
    if (!user || isPickingAvatar) return;

    setMessage("");
    setError("");
    setIsPickingAvatar(true);
    try {
      if (Platform.OS !== "web") {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setError("需要相簿權限才能更換頭貼");
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });
      if (result.canceled) return;

      const base64 = result.assets[0]?.base64;
      if (!base64) {
        setError("無法讀取這張圖片，請改選其他圖片");
        return;
      }
      if (base64.length > MAX_AVATAR_BASE64_LENGTH) {
        setError("圖片仍然太大，請選擇較小的圖片");
        return;
      }

      const avatar = `data:image/jpeg;base64,${base64}`;
      const updated = await updateProfile(user.id, {
        name: user.name,
        birthday: user.birthday,
        avatar_url: avatar,
      });
      await setUser(updated);
      setAvatarUrl(updated.avatar_url ?? "");
      setMessage("頭貼已更新");
    } catch (err) {
      setError(err instanceof Error ? err.message : "更換頭貼失敗");
    } finally {
      setIsPickingAvatar(false);
    }
  };

  const onSave = async () => {
    if (!user) return;
    setMessage("");
    setError("");
    try {
      const updated = await updateProfile(user.id, {
        name: name.trim(),
        birthday: birthday || null,
        avatar_url: avatarUrl || null,
      });
      await setUser(updated);
      setMessage("已儲存個人設定");
    } catch (err) {
      setError(err instanceof Error ? err.message : "儲存失敗");
    }
  };

  const onChangePassword = async () => {
    if (!user) return;
    setMessage("");
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("請完整輸入目前密碼、新密碼與確認密碼");
      return;
    }
    if (newPassword.length < 4 || newPassword.length > 60) {
      setError("新密碼長度需為 4 至 60 碼");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("兩次輸入的新密碼不一致");
      return;
    }
    if (currentPassword === newPassword) {
      setError("新密碼不能與目前密碼相同");
      return;
    }

    try {
      await changePassword(user.id, currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("密碼已變更");
    } catch (err) {
      setError(err instanceof Error ? err.message : "變更密碼失敗");
    }
  };

  const onSignOut = async () => {
    await signOut();
    router.replace("/");
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.form}>
        <View style={styles.profileHeader}>
          <Pressable
            accessibilityLabel="更換頭貼"
            accessibilityRole="button"
            disabled={isPickingAvatar}
            onPress={onPickAvatar}
            style={({ pressed }) => [
              styles.avatarButton,
              (pressed || isPickingAvatar) && styles.avatarButtonPressed,
            ]}
          >
            <UserAvatar
              name={name || user?.name || "我"}
              uri={avatarUrl}
              size={84}
            />
            <View style={styles.avatarBadge}>
              <Text style={styles.avatarBadgeText}>
                {isPickingAvatar ? "處理中" : "更換"}
              </Text>
            </View>
          </Pressable>
          <View style={styles.profileText}>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={commonStyles.rowMeta}>Email：{user?.username}</Text>
            <Text style={commonStyles.rowMeta}>ID：{user?.id}</Text>
            <Text style={styles.avatarHint}>點一下頭貼，從相簿或檔案中選取</Text>
          </View>
        </View>
        <TextInput placeholder="姓名" style={commonStyles.input} value={name} onChangeText={setName} />
        <TextInput placeholder="生日，例如 2001-01-01" style={commonStyles.input} value={birthday} onChangeText={setBirthday} />
        <TextInput
          placeholder="目前密碼"
          secureTextEntry
          style={commonStyles.input}
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <TextInput
          placeholder="新密碼"
          secureTextEntry
          style={commonStyles.input}
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <TextInput
          placeholder="確認新密碼"
          secureTextEntry
          style={commonStyles.input}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        {message ? <Text style={styles.success}>{message}</Text> : null}
        {error ? <Text style={commonStyles.error}>{error}</Text> : null}
        <Pressable style={commonStyles.button} onPress={onSave}>
          <Text style={commonStyles.buttonText}>儲存設定</Text>
        </Pressable>
        <Pressable style={commonStyles.secondaryButton} onPress={onChangePassword}>
          <Text style={commonStyles.secondaryButtonText}>變更密碼</Text>
        </Pressable>
        <Pressable style={commonStyles.secondaryButton} onPress={onSignOut}>
          <Text style={commonStyles.secondaryButtonText}>登出</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatarBadge: {
    backgroundColor: "rgba(15, 23, 42, 0.82)",
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 42,
    bottom: 0,
    left: 0,
    paddingVertical: 5,
    position: "absolute",
    right: 0,
  },
  avatarBadgeText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  avatarButton: {
    borderRadius: 42,
    overflow: "hidden",
  },
  avatarButtonPressed: {
    opacity: 0.7,
  },
  avatarHint: {
    color: "#2563eb",
    fontSize: 12,
    marginTop: 5,
  },
  form: {
    gap: 12,
    paddingBottom: 24,
  },
  name: {
    color: "#0f172a",
    fontSize: 20,
    fontWeight: "800",
  },
  profileHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    marginBottom: 8,
  },
  profileText: {
    flex: 1,
  },
  success: {
    color: "#16a34a",
    fontSize: 14,
  },
});
