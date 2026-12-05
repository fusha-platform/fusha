import 'package:material_ui/material_ui.dart';
import 'package:localization/exports.dart' as l10n;
import 'package:picasso/di/injection_container.dart';
import 'package:picasso/models/config.dart';

class ExpandableText extends StatefulWidget {
  final String text;
  final int trimLines;
  final String readMoreTranslation;
  final TextStyle? style;

  const ExpandableText({
    super.key,
    required this.text,
    this.trimLines = 1,
    required this.readMoreTranslation,
    this.style,
  });

  @override
  ExpandableTextState createState() => ExpandableTextState();
}

class ExpandableTextState extends State<ExpandableText> {
  bool _readMore = true;

  void _onTapLink() {
    setState(() => _readMore = !_readMore);
  }

  late bool isLangRTL;

  @override
  void initState() {
    super.initState();
    isLangRTL = l10n.Intl.getCurrentLocale() == 'ar';
  }

  @override
  Widget build(BuildContext context) {
    TextSpan link = TextSpan(
      text: _readMore ? " ...${widget.readMoreTranslation}" : " ", // length width around 44
      style: widget.style?.copyWith(
        color: sl<Config>().theme!.customerColor,
      ),
    );

    return GestureDetector(
      onTap: _onTapLink,
      child: LayoutBuilder(
        builder: (BuildContext context, BoxConstraints constraints) {
          assert(constraints.hasBoundedWidth);
          final double maxWidth = constraints.maxWidth;
          final double minWidth = constraints.minWidth;
          // Create a TextSpan with data
          final text = TextSpan(
            text: widget.text,
            style: widget.style,
          );
          // Layout and measure link
          TextPainter textPainter = TextPainter(
            text: link,
            textDirection: isLangRTL ? TextDirection.rtl : TextDirection.ltr,
            maxLines: widget.trimLines,
            ellipsis: '...',
          );
          textPainter.layout(minWidth: minWidth, maxWidth: maxWidth);
          final linkSize = textPainter.size;
          // Layout and measure text
          textPainter.text = text;
          textPainter.layout(minWidth: minWidth, maxWidth: maxWidth);
          final textSize = textPainter.size;
          // Get the endIndex of data
          int? endIndex;

          TextPosition pos = textPainter.getPositionForOffset(Offset(
            textSize.width,
            textSize.height,
          ));

          if (textSize.width > 4 * linkSize.width) {
            pos = textPainter.getPositionForOffset(Offset(
              textSize.width - linkSize.width,
              textSize.height,
            ));
            endIndex = textPainter.getOffsetBefore(pos.offset);
            TextSpan textSpan;
            if (textPainter.didExceedMaxLines) {
              textSpan = TextSpan(
                text: _readMore ? widget.text.substring(0, endIndex) : widget.text,
                style: widget.style,
                children: [link],
              );
            } else {
              textSpan = TextSpan(
                text: widget.text,
                style: widget.style,
              );
            }
            return Text.rich(
              overflow: TextOverflow.visible,
              textSpan,
            );
          }
          return Text(
            widget.text,
            style: widget.style,
          );
        },
      ),
    );
  }
}
