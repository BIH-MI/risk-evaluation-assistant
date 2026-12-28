import {
  describeSharedUsers,
  mergeFields,
  mergeSharedUsers,
  textField,
} from "utils/compareVersions";

export const EMPTY_RECIPIENT_FORM = {
  name: "",
  description: "",
  organizationLink: "",
  sharedUsernames: [],
};

export function mapRecipientToFormValues(recipient) {
  return {
    name: recipient.name || "",
    description: recipient.description || "",
    organizationLink: recipient.organizationLink || "",
    sharedUsernames: recipient.sharedUsernames || [],
  };
}

/** Lists the entries of the form for the comparison with a newer version. */
export function describeRecipient(values, t) {
  return [
    textField("name", t("recipients.form.organizationLabel"), values.name),
    textField(
      "description",
      t("recipients.form.descriptionLabel"),
      values.description
    ),
    textField(
      "organizationLink",
      t("recipients.form.organizationLinkLabel"),
      values.organizationLink
    ),
    ...describeSharedUsers(
      values.sharedUsernames,
      t("recipients.form.sharedWithLabel")
    ),
  ];
}

export function mergeRecipient(savedValues, ownValues, keepOwn) {
  return {
    ...mergeFields(savedValues, ownValues, keepOwn),
    sharedUsernames: mergeSharedUsers(
      savedValues.sharedUsernames,
      ownValues.sharedUsernames,
      keepOwn
    ),
  };
}
