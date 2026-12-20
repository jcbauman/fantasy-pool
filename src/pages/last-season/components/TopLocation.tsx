import { FC } from "react";
import { LocationPerformance } from "../../../types";
import {
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import { normalizeStat } from "../../../utils/statsUtils";

export const TopLocation: FC<{
  locationPerformance?: LocationPerformance;
}> = ({ locationPerformance }) => {
  if (!locationPerformance) return <></>;
  return (
    <Card sx={{ flexShrink: 0, p: 2 }}>
      <Typography sx={{ mb: 1 }}>Performance By Location</Typography>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell></TableCell>
              <TableCell>
                <Typography variant="overline">Location</Typography>
              </TableCell>
              <TableCell>
                <Typography variant="overline">Total PTS</Typography>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>
                <Typography variant="caption">Best</Typography>
              </TableCell>
              <TableCell>
                <Typography noWrap>
                  <i>{locationPerformance.best.name}</i>
                </Typography>
              </TableCell>
              <TableCell>
                <Typography>
                  {normalizeStat(locationPerformance.best.totalPoints)}
                </Typography>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <Typography variant="caption">Worst</Typography>
              </TableCell>
              <TableCell>
                <Typography noWrap>
                  <i>{locationPerformance.worst.name}</i>
                </Typography>
              </TableCell>
              <TableCell>
                <Typography>
                  {normalizeStat(locationPerformance.worst.totalPoints)}
                </Typography>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <Typography variant="caption">Total</Typography>
              </TableCell>
              <TableCell>
                <Typography noWrap># of Locations</Typography>
              </TableCell>
              <TableCell>
                <Typography>{locationPerformance.locationsCount}</Typography>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
};
