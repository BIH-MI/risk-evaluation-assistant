import {
  Dialog as MuiDialog,
  DialogActions as MuiDialogActions,
  DialogContent as MuiDialogContent,
  DialogContentText as MuiDialogContentText,
  DialogTitle as MuiDialogTitle,
} from "@mui/material";
import { styled } from "@mui/material/styles";

export const RADialogRoot = styled(MuiDialog)(({ theme, ownerState }) => ({
  "& .MuiPaper-root": {
    backgroundColor: ownerState.darkMode
      ? theme.palette.background.paper
      : theme.palette.background.default,
  },
}));

export const RADialogTitleRoot = styled(MuiDialogTitle)(({ theme }) => ({
  color: theme.palette.text.primary,
}));

export const RADialogContentRoot = styled(MuiDialogContent)(
  ({ theme }) => ({})
);

export const RADialogContentTextRoot = styled(MuiDialogContentText)(
  ({ theme }) => ({
    color: theme.palette.text.primary,
  })
);

export const RADialogActionsRoot = styled(MuiDialogActions)(({ theme }) => ({
  padding: theme.spacing(1, 3, 2),
}));
