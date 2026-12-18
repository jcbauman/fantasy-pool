import {
  addDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { FullSeasonRecordObject, SeasonRecords } from "../../types";
import { RECORDS_COLLECTION } from "../firebase/controller";
import { getSeasonStart } from "../../utils/dateUtils";
import { sendErrorNotification } from "../../shared-components/toasts/notificationToasts";
import { db } from "../firebase/firebaseConfig";

export const getPastSeasonHistoricalRecord = async (
  seasonStart?: string
): Promise<SeasonRecords | undefined> => {
  const lastSeasonEnd = seasonStart ?? getSeasonStart();
  try {
    if (!lastSeasonEnd) throw new Error("No date");
    const q = query(
      RECORDS_COLLECTION,
      where("seasonEndDate", "==", lastSeasonEnd)
    );
    const querySnapshot = await getDocs(q);
    const documents = querySnapshot.docs.map((doc) => ({
      ...doc.data(),
    })) as FullSeasonRecordObject[];

    const mostRecent = documents
      .filter((doc) => doc.createdAt)
      .sort((a, b) => b.createdAt!.toMillis() - a.createdAt!.toMillis())[0];

    return (mostRecent ?? documents[0])?.records;
  } catch (error) {
    sendErrorNotification(`Error querying historical record: ${error} `);
    return undefined;
  }
};

export const getAllRecordsForLeague = async (
  leagueId: string
): Promise<FullSeasonRecordObject[] | undefined> => {
  const q = query(RECORDS_COLLECTION, where("leagueId", "==", leagueId));

  try {
    const querySnapshot = await getDocs(q);
    const documents = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as (FullSeasonRecordObject & { id: string })[];

    const recordsByDate = new Map<string, typeof documents>();

    documents.forEach((doc) => {
      const group = recordsByDate.get(doc.seasonEndDate) ?? [];
      group.push(doc);
      recordsByDate.set(doc.seasonEndDate, group);
    });

    return Array.from(recordsByDate.values()).map((group) => {
      const mostRecent = group
        .filter((doc) => doc.createdAt)
        .sort((a, b) => b.createdAt!.toMillis() - a.createdAt!.toMillis())[0];

      return mostRecent ?? group[0];
    });
  } catch (error) {
    sendErrorNotification(`Error querying records: ${error}`);
    return [];
  }
};

export const addNewSeasonRecords = async (
  record: FullSeasonRecordObject
): Promise<string | undefined> => {
  try {
    const docRef = await addDoc(RECORDS_COLLECTION, { ...record });
    return docRef.id;
  } catch (e) {
    console.error("Unable to add records, missing permissions");
  }
};

export const updateExistingRecord = async (
  resolvedRecord: Omit<FullSeasonRecordObject, "id">,
  recordId: string,
  onSuccess?: () => void,
  onError?: () => void
): Promise<void> => {
  try {
    const docRef = doc(db, "records", recordId);
    await updateDoc(docRef, resolvedRecord);
    onSuccess?.();
  } catch (e) {
    console.error("Unable to update record, missing permissions");
    onError?.();
  }
};
