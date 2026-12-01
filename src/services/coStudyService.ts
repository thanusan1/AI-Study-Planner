import { supabase } from "../lib/supabase";

export interface StudyRoom {
  $id?: string;
  name: string;
  description: string;
  membersCount: number;
  maxMembers: number;
  timerMode: "work" | "break";
  isPrivate: boolean;
  inviteToken?: string | null;
  creatorId: string;
  createdAt: string;
}

export interface StudyRoomMessage {
  $id?: string;
  roomId: string;
  senderName: string;
  senderId: string;
  message: string;
  timestamp: string;
  isSystem?: boolean;
}

export interface StudyRoomMember {
  $id?: string;
  roomId: string;
  userId: string;
  userName: string;
  status: string;
  isFocusing: boolean;
  lastActive: string;
}

type RoomRow = {
  id: string;
  name: string;
  description: string | null;
  membersCount: number;
  maxMembers: number;
  timerMode: "work" | "break";
  isPrivate: boolean;
  inviteToken: string | null;
  creatorId: string;
  createdAt: string;
};

type MessageRow = {
  id: string;
  roomId: string;
  senderName: string;
  senderId: string;
  message: string;
  timestamp: string;
  isSystem: boolean;
};

type MemberRow = {
  id: string;
  roomId: string;
  userId: string;
  userName: string;
  status: string | null;
  isFocusing: boolean;
  lastActive: string;
};

function mapRoom(row: RoomRow): StudyRoom {
  return {
    $id: row.id,
    name: row.name,
    description: row.description ?? "",
    membersCount: row.membersCount,
    maxMembers: row.maxMembers,
    timerMode: row.timerMode,
    isPrivate: row.isPrivate,
    inviteToken: row.inviteToken,
    creatorId: row.creatorId,
    createdAt: row.createdAt,
  };
}

function mapMessage(row: MessageRow): StudyRoomMessage {
  return {
    $id: row.id,
    roomId: row.roomId,
    senderName: row.senderName,
    senderId: row.senderId,
    message: row.message,
    timestamp: new Date(row.timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    isSystem: row.isSystem,
  };
}

function mapMember(row: MemberRow): StudyRoomMember {
  return {
    $id: row.id,
    roomId: row.roomId,
    userId: row.userId,
    userName: row.userName,
    status: row.status ?? "",
    isFocusing: row.isFocusing,
    lastActive: row.lastActive,
  };
}

class CoStudyService {
  private connectionCheckPromise: Promise<boolean> | null = null;

  async checkBackendConnection(): Promise<boolean> {
    if (!this.connectionCheckPromise) {
      this.connectionCheckPromise = (async () => {
        const { error } = await supabase
          .from("studyRooms")
          .select("id")
          .limit(1);
        if (error) throw error;
        return true;
      })().catch((error: unknown) => {
        this.connectionCheckPromise = null;
        throw error;
      });
    }
    return this.connectionCheckPromise;
  }

  async getRoomById(roomId: string): Promise<StudyRoom | null> {
    const { data, error } = await supabase
      .from("studyRooms")
      .select("*")
      .eq("id", roomId)
      .maybeSingle();
    if (error) throw error;
    return data ? mapRoom(data as RoomRow) : null;
  }

  async getRooms(_currentUserId?: string): Promise<StudyRoom[]> {
    const { data, error } = await supabase
      .from("studyRooms")
      .select("*")
      .order("createdAt", { ascending: false })
      .limit(100);
    if (error) throw error;
    return (data ?? []).map((row) => mapRoom(row as RoomRow));
  }

  async createRoom(
    room: Omit<StudyRoom, "$id" | "membersCount" | "timerMode">,
  ): Promise<StudyRoom> {
    const { data, error } = await supabase
      .from("studyRooms")
      .insert({
        name: room.name,
        description: room.description,
        membersCount: 0,
        maxMembers: room.maxMembers,
        timerMode: "work",
        isPrivate: room.isPrivate,
        inviteToken: room.isPrivate ? crypto.randomUUID() : null,
        creatorId: room.creatorId,
        createdAt: room.createdAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapRoom(data as RoomRow);
  }

  async deleteRoom(roomId: string): Promise<void> {
    const { data, error } = await supabase
      .from("studyRooms")
      .delete()
      .eq("id", roomId)
      .select("id")
      .single();
    if (error) throw error;
    if (!data) throw new Error("Study room was not deleted.");
  }

  async updateRoomTimer(
    roomId: string,
    timerUpdate: { timerMode: "work" | "break" },
  ): Promise<void> {
    const { data, error } = await supabase
      .from("studyRooms")
      .update(timerUpdate)
      .eq("id", roomId)
      .select("id")
      .single();
    if (error) throw error;
    if (!data) throw new Error("Study room timer was not updated.");
  }

  async joinRoom(
    roomId: string,
    userId: string,
    userName: string,
    inviteToken?: string | null,
  ): Promise<void> {
    if (inviteToken) {
      const { error } = await supabase.rpc("join_private_study_room", {
        target_room_id: roomId,
        invite_token: inviteToken,
        member_name: userName,
      });
      if (error) throw error;
      return;
    }

    const { error } = await supabase.from("studyRoomMembers").upsert(
      {
        roomId,
        userId,
        userName,
        status: "Focusing: Just joined the room",
        isFocusing: true,
        lastActive: new Date().toISOString(),
      },
      { onConflict: "roomId,userId" },
    );
    if (error) throw error;
  }

  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from("studyRoomMembers")
      .delete()
      .eq("roomId", roomId)
      .eq("userId", userId);
    if (error) throw error;
  }

  async updateMemberStatus(
    roomId: string,
    userId: string,
    status: string,
    isFocusing: boolean,
  ): Promise<void> {
    const { data, error } = await supabase
      .from("studyRoomMembers")
      .update({ status, isFocusing, lastActive: new Date().toISOString() })
      .eq("roomId", roomId)
      .eq("userId", userId)
      .select("id")
      .single();
    if (error) throw error;
    if (!data) throw new Error("Study room presence was not updated.");
  }

  async getRoomMembers(roomId: string): Promise<StudyRoomMember[]> {
    const { data, error } = await supabase
      .from("studyRoomMembers")
      .select("*")
      .eq("roomId", roomId)
      .order("lastActive", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => mapMember(row as MemberRow));
  }

  async pulsePresence(roomId: string, userId: string): Promise<void> {
    const { data, error } = await supabase
      .from("studyRoomMembers")
      .update({ lastActive: new Date().toISOString() })
      .eq("roomId", roomId)
      .eq("userId", userId)
      .select("id")
      .single();
    if (error) throw error;
    if (!data) throw new Error("Study room presence was not refreshed.");
  }

  async pruneInactiveMembers(roomId: string): Promise<void> {
    const { error } = await supabase.rpc("prune_inactive_room_members", {
      target_room_id: roomId,
    });
    if (error) throw error;
  }

  async getMessages(roomId: string): Promise<StudyRoomMessage[]> {
    const { data, error } = await supabase
      .from("studyRoomMessages")
      .select("*")
      .eq("roomId", roomId)
      .order("timestamp", { ascending: true })
      .limit(100);
    if (error) throw error;
    return (data ?? []).map((row) => mapMessage(row as MessageRow));
  }

  async sendMessage(
    roomMessage: Omit<StudyRoomMessage, "$id">,
  ): Promise<StudyRoomMessage> {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!authData.user) throw new Error("You must be signed in to send a message.");
    const { data, error } = await supabase
      .from("studyRoomMessages")
      .insert({
        ...roomMessage,
        senderId: authData.user.id,
        timestamp: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapMessage(data as MessageRow);
  }

  private subscribe(
    table: "studyRooms" | "studyRoomMessages" | "studyRoomMembers",
    roomId: string | null,
    callback: (payload: unknown) => void,
  ): () => void {
    const channel = supabase
      .channel(`study-planner:${table}:${roomId ?? "all"}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          ...(roomId
            ? {
                filter:
                  table === "studyRooms" ? `id=eq.${roomId}` : `roomId=eq.${roomId}`,
              }
            : {}),
        },
        callback,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(`Supabase realtime subscription failed for ${table}.`);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  subscribeToMessages(
    roomId: string,
    callback: (message: StudyRoomMessage) => void,
  ): () => void {
    return this.subscribe("studyRoomMessages", roomId, (event) => {
      const payload = event as { new: MessageRow };
      if (payload.new?.id) callback(mapMessage(payload.new));
    });
  }

  subscribeToMembers(roomId: string, callback: () => void): () => void {
    return this.subscribe("studyRoomMembers", roomId, callback);
  }

  subscribeToRoomTimer(
    roomId: string,
    callback: (timerMode: "work" | "break") => void,
  ): () => void {
    return this.subscribe("studyRooms", roomId, (event) => {
      const payload = event as { new: RoomRow };
      if (payload.new?.timerMode) callback(payload.new.timerMode);
    });
  }

  subscribeToRooms(callback: () => void): () => void {
    return this.subscribe("studyRooms", null, callback);
  }
}

export default new CoStudyService();
