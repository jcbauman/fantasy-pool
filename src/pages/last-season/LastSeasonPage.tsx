import { Card, Stack, Tab, Tabs, Typography } from "@mui/material";
import { FC, useEffect, useState } from "react";
import { PageContainer } from "../../shared-components/PageContainer";
import { useAppContext } from "../../context/AppContext";
import { RankingTable } from "./components/RankingTable";
import { YourPosition } from "./components/YourPosition";
import { TopLocation } from "./components/TopLocation";
import { PlayerSeasonStats } from "../player-detail/components/PlayerSeasonStats";
import { usePlayerParams } from "../../shared-components/hooks/usePlayerParam";
import { canSeeLastSeason } from "../../utils/gameUtils";
import { useConfetti } from "../../shared-components/hooks/useConfetti";
import { ScratchKing } from "./components/ScratchKing";
import { PlayerPicker } from "../../shared-components/PlayerPicker";
import { useNavigate } from "react-router-dom";
import { SeasonPicker } from "../../shared-components/SeasonPicker";
import { getSeasonStart, getXMonthsAgo } from "../../utils/dateUtils";
import { getAllRecordsForLeague } from "../../backend/endpoints/records";
import { FullSeasonRecordObject, SeasonRecords } from "../../types";
import { PlayerSeasonChart } from "./components/PlayerSeasonChart";

export const LastSeasonPage: FC = () => {
  const { player, loading: loadingPlayer } = usePlayerParams(true);
  const {
    league,
    authState: { user },
  } = useAppContext();
  const { confettiComponent, launchConfetti } = useConfetti();

  //number of seasons ago
  const [numSeasonOnView, setNumSeasonOnView] = useState(1);
  const [seasonOnView, setSeasonOnView] = useState<SeasonRecords | undefined>(
    undefined
  );
  const [twoSeasonsAgoRecordsOnView, setTwoSeasonsAgoRecordsOnView] = useState<
    SeasonRecords | undefined
  >(undefined);
  const [currTab, setCurrTab] = useState(0);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [allRecords, setAllRecords] = useState<FullSeasonRecordObject[]>([]);
  useEffect(() => {
    const target = allRecords.find(
      (r) =>
        r.seasonEndDate ===
        getSeasonStart(getXMonthsAgo((numSeasonOnView - 1) * 3))
    );
    const prevTarget = allRecords.find(
      (r) =>
        r.seasonEndDate === getSeasonStart(getXMonthsAgo(numSeasonOnView * 3))
    );
    setSeasonOnView(target?.records);
    setTwoSeasonsAgoRecordsOnView(prevTarget?.records);
  }, [numSeasonOnView, allRecords]);

  const navigate = useNavigate();
  const showLastSeasonTab = canSeeLastSeason(seasonOnView, player?.id);
  const playerPlaced =
    player?.id && seasonOnView && seasonOnView?.[player?.id]?.rank < 4;

  useEffect(() => {
    if (playerPlaced) launchConfetti();
  }, [playerPlaced]);

  useEffect(() => {
    const fetchPlayerData = async (leagueId: string) => {
      setLoadingRecords(true);
      const records = await getAllRecordsForLeague(leagueId);
      setAllRecords(records ?? []);
      setLoadingRecords(false);
    };
    if (league?.id) {
      fetchPlayerData(league.id);
    }
  }, [league?.id]);

  return (
    <PageContainer loading={loadingPlayer || loadingRecords} authedRoute>
      <Stack direction="column">
        <Tabs
          sx={{ width: "100%", mb: 2 }}
          value={currTab}
          onChange={(_e, newValue) => setCurrTab(newValue)}
        >
          <Tab label="By season" value={0} sx={{ flex: 1 }} />
          <Tab label="All-time" value={1} sx={{ flex: 1 }} />
        </Tabs>
        {currTab === 0 ? (
          <Stack direction="column">
            <Stack sx={{ px: 1, gap: 1 }}>
              <Stack sx={{ h: 0 }}>{confettiComponent()}</Stack>
              <SeasonPicker
                seasonsAgo={numSeasonOnView}
                onChange={setNumSeasonOnView}
              />
            </Stack>
            {showLastSeasonTab && player && seasonOnView ? (
              <Stack
                direction="column"
                sx={{ width: "100%", height: "100%", p: 1, overflowY: "auto" }}
                spacing={2}
              >
                <YourPosition player={player} records={seasonOnView} />
                {player && (
                  <PlayerSeasonStats
                    rawStats={seasonOnView[player.id]}
                    player={player}
                  />
                )}
                <RankingTable
                  records={seasonOnView}
                  twoSeasonsAgoRecords={twoSeasonsAgoRecordsOnView}
                />
                <TopLocation
                  locationPerformance={
                    seasonOnView[player.id]?.locationPerformance
                  }
                />
                <ScratchKing records={seasonOnView} />
                <Card sx={{ p: 1, width: "full" }}>
                  <Typography variant="caption" sx={{ pb: 1 }}>
                    View as a different player:
                  </Typography>
                  <PlayerPicker
                    onChange={(pID: string) =>
                      navigate(`/last-season/${pID ?? ""}`)
                    }
                    value={player}
                  />
                </Card>
              </Stack>
            ) : (
              <Stack
                sx={{
                  height: "100%",
                  width: "100%",
                  alignItems: "center",
                  justifyContent: "center",
                  mt: 2,
                  gap: 2,
                  px: 1,
                }}
              >
                <Typography>
                  No games to show for this player from this season
                </Typography>
                <Card sx={{ p: 1, width: "100%", flexShrink: 0 }}>
                  <Typography variant="caption" sx={{ mb: 2 }}>
                    View stats of a different player:
                  </Typography>
                  <PlayerPicker
                    onChange={(pID: string) =>
                      navigate(`/last-season/${pID ?? ""}`)
                    }
                    value={player}
                  />
                </Card>
              </Stack>
            )}
          </Stack>
        ) : (
          <Stack direction="column" sx={{ p: 1 }}>
            <Typography sx={{ px: 1, textDecoration: "italic" }}>
              All-time stats visualizer
            </Typography>
            <Stack direction="column" sx={{ p: 1, mb: 1 }}>
              <Typography variant="caption">
                View your performance over time for individual stats, and
                compare to other players in your league.
              </Typography>
            </Stack>
            <PlayerSeasonChart seasons={allRecords} playerId={player?.id} />
          </Stack>
        )}
      </Stack>
    </PageContainer>
  );
};
