import 'package:material_ui/material_ui.dart';
import 'package:picasso/models/theme.dart';

class PicassoThemeExtension extends ThemeExtension<PicassoThemeExtension> {
  final PicassoTheme data;

  const PicassoThemeExtension(this.data);

  @override
  PicassoThemeExtension lerp(PicassoThemeExtension? other, double t) => t < 0.5 ? this : (other ?? this);

  @override
  PicassoThemeExtension copyWith({PicassoTheme? data}) => PicassoThemeExtension(data ?? this.data);
}

// Use context.t to access the full PicassoTheme reactively (rebuilds on theme change).
// Example: context.t.customerColor, context.t.defaultTextColor, context.t.fontLighter
extension PicassoThemeContext on BuildContext {
  PicassoTheme get t => Theme.of(this).extension<PicassoThemeExtension>()!.data;
}
