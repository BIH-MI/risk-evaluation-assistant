import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Breadcrumbs as MuiBreadcrumbs } from "@mui/material";
import Icon from "@mui/material/Icon";
import RATypography from "components/display/RATypography";
import RABox from "components/layout/RABox";

import { useTranslation } from "react-i18next";

// Translation keys for the parts of an address. The id of a record has none.
const SEGMENT_LABELS = {
  datasets: "navigation.datasets",
  recipients: "navigation.recipients",
  assessments: "navigation.assessments",
  "data-sharing-activities": "navigation.dataSharingActivities",
  configuration: "navigation.configurations",
  "attribute-scoring-systems": "navigation.attributeScoringSystems",
  documentation: "navigation.documentation",
  new: "navigation.new",
  edit: "navigation.edit",
  view: "navigation.view",
  report: "navigation.report",
};

/**
 * Splits an address into its breadcrumbs. Only those that lead to another page have a
 * path. For "/datasets/5/assessments/new", these are "/datasets" and
 * "/datasets/assessments", while "5" and "new" are only text.
 */
function getBreadcrumbs(pathname, routes) {
  const segments = pathname.toLowerCase().split("/").filter(Boolean);
  const breadcrumbs = [];
  let path = "";

  segments.forEach((segment, index) => {
    const labelKey = SEGMENT_LABELS[segment];
    // The address of an overview page does not contain the id of a record.
    if (labelKey) path += `/${segment}`;

    const isCurrentPage = index === segments.length - 1;
    const hasPage = labelKey && routes.some(({ route }) => route === path);
    breadcrumbs.push({
      segment,
      labelKey,
      path: hasPage && !isCurrentPage ? path : null,
    });
  });

  return breadcrumbs;
}

/** Shows where the current page belongs, and its title. */
function Breadcrumbs({ icon, title, pathname, routes, light }) {
  const { t } = useTranslation();

  return (
    <RABox mr={{ xs: 0, xl: 8 }}>
      <MuiBreadcrumbs
        sx={{
          "& .MuiBreadcrumbs-separator": {
            color: ({ palette: { white, grey } }) =>
              light ? white.main : grey[600],
          },
        }}
      >
        <Link to="/">
          <RATypography
            component="span"
            variant="body2"
            color={light ? "white" : "dark"}
            opacity={light ? 0.8 : 0.5}
            sx={{ lineHeight: 0 }}
          >
            <Icon>{icon}</Icon>
          </RATypography>
        </Link>

        {getBreadcrumbs(pathname, routes).map(
          ({ segment, labelKey, path }, index) => {
            const key = `${segment}-${index}`;
            const label = (
              <RATypography
                key={key}
                component="span"
                variant="button"
                fontWeight="regular"
                textTransform="none"
                color={light ? "white" : "dark"}
                opacity={light ? 0.8 : 0.5}
                sx={{ lineHeight: 0 }}
              >
                {labelKey ? t(labelKey) : segment}
              </RATypography>
            );

            return path ? (
              <Link key={key} to={path}>
                {label}
              </Link>
            ) : (
              label
            );
          }
        )}
      </MuiBreadcrumbs>

      <RATypography
        fontWeight="bold"
        textTransform="none"
        variant="h6"
        color={light ? "white" : "dark"}
        noWrap
      >
        {title && t(title)}
      </RATypography>
    </RABox>
  );
}

Breadcrumbs.defaultProps = {
  title: "",
  light: false,
};

Breadcrumbs.propTypes = {
  icon: PropTypes.node.isRequired,
  /** Translation key. */
  title: PropTypes.string,
  pathname: PropTypes.string.isRequired,
  routes: PropTypes.arrayOf(PropTypes.object).isRequired,
  light: PropTypes.bool,
};

export default Breadcrumbs;
