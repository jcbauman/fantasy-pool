import { FC, useEffect, useState } from "react";
import { PageContainer } from "../../shared-components/PageContainer";
import { Button, Card, Stack } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import { handleExportGames, handleExportRecords } from "./adminUtils";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import { getSeasonStart, getXMonthsAgo } from "../../utils/dateUtils";
import { createRecordsForPlayers } from "../players/utils/playerUtils";
import {
  addNewSeasonRecords,
  getAllRecordsForLeague,
} from "../../backend/endpoints/records";
import {
  sendErrorNotification,
  sendSuccessNotification,
} from "../../shared-components/toasts/notificationToasts";
import { clearGame } from "../../redux/gameSlice";
import { Clear } from "@mui/icons-material";
import { useDispatch } from "react-redux";
import { Timestamp } from "firebase/firestore";
import { SeasonPicker } from "../../shared-components/SeasonPicker";
import { copyToClipboard } from "../stats-wrapped/wrappedUtils";
import { FullSeasonRecordObject } from "../../types";

export const AppAdminPage: FC = () => {
  const {
    games,
    players,
    scoringMatrix,
    league,
    authState: { user },
  } = useAppContext();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [numSeasonOnView, setNumSeasonOnView] = useState(1);
  if (!user || !user.isAppAdmin) {
    navigate("/profile");
  }
  const message = `You have been invited to join my Fantasy Pool league. Get started at https://www.fantasy-pool.com/#/sign-in?leagueInvite=${process.env.REACT_APP_LEAGUE_PASSWORD}`;
  const smsUrl = `sms:?body=${message}`;

  const [allRecords, setAllRecords] = useState<FullSeasonRecordObject[]>([]);
  useEffect(() => {
    const fetchPlayerData = async (leagueId: string) => {
      const records = await getAllRecordsForLeague(leagueId);
      setAllRecords(records ?? []);
    };
    if (league?.id) {
      fetchPlayerData(league.id);
    }
  }, [league?.id]);

  return (
    <PageContainer authedRoute>
      <Stack direction="column" spacing={3} sx={{ p: 2 }}>
        <Card sx={{ p: 2 }}>
          <Button
            fullWidth
            variant="outlined"
            href={smsUrl}
            target="_blank"
            startIcon={<SendOutlinedIcon />}
          >
            Send league invite message
          </Button>
        </Card>
        <Card sx={{ p: 2, gap: 1, display: "flex", flexDirection: "column" }}>
          <Button
            startIcon={<FileDownloadOutlinedIcon />}
            fullWidth
            variant="outlined"
            onClick={() => handleExportGames(games)}
          >
            Export {games.length} games to file
          </Button>
          <Button
            startIcon={<FileDownloadOutlinedIcon />}
            fullWidth
            variant="outlined"
            onClick={() => handleExportRecords(allRecords)}
          >
            Export {allRecords.length} league records to file
          </Button>
        </Card>
        <Card sx={{ p: 2 }}>
          <SeasonPicker
            seasonsAgo={numSeasonOnView}
            onChange={setNumSeasonOnView}
          />
          <Button
            startIcon={<QueryStatsIcon />}
            fullWidth
            variant="outlined"
            onClick={async () => {
              const records = await createRecordsForPlayers(
                players,
                scoringMatrix,
                numSeasonOnView
              );
              if (!records) {
                sendErrorNotification("No records to save");
                return;
              }
              const seasonEndDate = getSeasonStart(
                getXMonthsAgo((numSeasonOnView - 1) * 3)
              );
              const resolvedRecords = {
                records,
                leagueId: league?.id ?? "",
                seasonEndDate,
                createdAt: Timestamp.fromDate(new Date()),
              };
              const newId = await addNewSeasonRecords(resolvedRecords);
              if (newId) {
                console.log(newId);
                copyToClipboard(newId);
                sendSuccessNotification(
                  `Successfully added new record ending on ${seasonEndDate}, ID copied to clipboard`
                );
              } else {
                sendErrorNotification("Failed to add new record");
              }
            }}
          >
            Calculate season records
          </Button>
        </Card>
        <Card sx={{ p: 2 }}>
          <Button
            startIcon={<Clear />}
            fullWidth
            variant="outlined"
            onClick={() => {
              dispatch(clearGame());
            }}
          >
            Clear current game
          </Button>
        </Card>
      </Stack>
    </PageContainer>
  );
};
