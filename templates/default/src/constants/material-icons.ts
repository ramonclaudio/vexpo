import accountCircle from "@expo/material-symbols/account_circle.xml";
import bolt from "@expo/material-symbols/bolt.xml";
import build from "@expo/material-symbols/build.xml";
import checkCircle from "@expo/material-symbols/check_circle.xml";
import chevronDown from "@expo/material-symbols/keyboard_arrow_down.xml";
import chevronRight from "@expo/material-symbols/chevron_right.xml";
import trash from "@expo/material-symbols/delete.xml";
import description from "@expo/material-symbols/description.xml";
import devices from "@expo/material-symbols/devices.xml";
import error from "@expo/material-symbols/error.xml";
import feedback from "@expo/material-symbols/feedback.xml";
import help from "@expo/material-symbols/help.xml";
import home from "@expo/material-symbols/home.xml";
import mail from "@expo/material-symbols/mail.xml";
import markEmailUnread from "@expo/material-symbols/mark_email_unread.xml";
import mobileVibrate from "@expo/material-symbols/mobile_vibrate.xml";
import notifications from "@expo/material-symbols/notifications.xml";
import passkey from "@expo/material-symbols/passkey.xml";
import pending from "@expo/material-symbols/pending.xml";
import personAdd from "@expo/material-symbols/person_add.xml";
import photoCamera from "@expo/material-symbols/photo_camera.xml";
import search from "@expo/material-symbols/search.xml";
import select from "@expo/material-symbols/select.xml";
import send from "@expo/material-symbols/send.xml";
import settings from "@expo/material-symbols/settings.xml";
import shieldLock from "@expo/material-symbols/shield_lock.xml";
import stethoscope from "@expo/material-symbols/stethoscope.xml";
import tune from "@expo/material-symbols/tune.xml";
import visibility from "@expo/material-symbols/visibility.xml";
import visibilityOff from "@expo/material-symbols/visibility_off.xml";
import warning from "@expo/material-symbols/warning.xml";
import type { SFSymbol } from "sf-symbols-typescript";

export const MATERIAL_ICONS = {
  "bell.fill": notifications,
  "bolt.fill": bolt,
  "camera.circle.fill": photoCamera,
  "camera.fill": photoCamera,
  "checkmark.circle.fill": checkCircle,
  "chevron.down": chevronDown,
  "chevron.right": chevronRight,
  "doc.text.fill": description,
  "ellipsis.circle": pending,
  "envelope.badge": markEmailUnread,
  "envelope.fill": mail,
  "exclamationmark.bubble.fill": feedback,
  "exclamationmark.circle.fill": error,
  "exclamationmark.triangle": warning,
  "exclamationmark.triangle.fill": warning,
  eye: visibility,
  "eye.slash": visibilityOff,
  "gearshape.fill": settings,
  "hammer.fill": build,
  "house.fill": home,
  "iphone.radiowaves.left.and.right": mobileVibrate,
  "list.bullet.rectangle.portrait": devices,
  "list.bullet.rectangle.portrait.fill": devices,
  "lock.shield": shieldLock,
  "lock.shield.fill": shieldLock,
  magnifyingglass: search,
  "paperplane.fill": send,
  "person.badge.key.fill": passkey,
  "person.crop.circle.badge.plus": personAdd,
  "person.crop.circle.fill": accountCircle,
  "questionmark.bubble.fill": help,
  "questionmark.circle": help,
  "questionmark.circle.fill": help,
  "slider.horizontal.3": tune,
  "square.dashed": select,
  stethoscope,
  trash,
} as const satisfies Partial<Record<SFSymbol, number>>;

export type IconName = keyof typeof MATERIAL_ICONS;
