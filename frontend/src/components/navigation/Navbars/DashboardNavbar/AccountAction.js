import PropTypes from "prop-types";
import ButtonBase from "@mui/material/ButtonBase";

import RABox from "components/layout/RABox";
import { accountAction } from "./styles";

/** Action of the account popup. The complete row is clickable. */
export default function AccountAction({ icon, label, ...rest }) {
  return (
    <ButtonBase sx={accountAction} {...rest}>
      {/* The fixed width aligns the labels, because the icons differ in size. */}
      <RABox component="span" display="flex" justifyContent="center" width={24}>
        {icon}
      </RABox>
      {label}
    </ButtonBase>
  );
}

AccountAction.propTypes = {
  icon: PropTypes.node.isRequired,
  label: PropTypes.string.isRequired,
};
