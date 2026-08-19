/**
 * Geo-Redirect for WooCommerce popup script
 *
 * @package GeoRedirectForWooCommerce
 * @since 1.0.0
 */

(function($) {
    'use strict';

    // Check if we should run
    if (typeof wc_geo_redirect === 'undefined') {
        return;
    }

    var i18n = wc_geo_redirect.i18n || {};

    /**
     * Console logging, only when WP_DEBUG is on
     */
    function debugLog() {
        if (wc_geo_redirect.debug_mode && window.console && window.console.log) {
            window.console.log.apply(window.console, arguments);
        }
    }

    /**
     * Console error logging, only when WP_DEBUG is on
     */
    function debugError() {
        if (wc_geo_redirect.debug_mode && window.console && window.console.error) {
            window.console.error.apply(window.console, arguments);
        }
    }

    /**
     * Check if user has already made a choice
     */
    function getCookie(name) {
        var nameEQ = name + "=";
        var ca = document.cookie.split(';');
        for(var i = 0; i < ca.length; i++) {
            var c = ca[i];
            while (c.charAt(0) === ' ') {
                c = c.substring(1, c.length);
            }
            if (c.indexOf(nameEQ) === 0) {
                return c.substring(nameEQ.length, c.length);
            }
        }
        return null;
    }

    /**
     * Set cookie for user choice
     */
    function setCookie(name, value, days) {
        var expires = "";
        if (days) {
            var date = new Date();
            date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
            expires = "; expires=" + date.toUTCString();
        }
        document.cookie = name + "=" + (value || "")  + expires + "; path=/; SameSite=Lax";
    }

    /**
     * Create and show the popup
     */
    function showPopup(response) {
        debugLog('Showing popup with response:', response);

        // Get country flag
        var flag = response.country === 'US' ? '🇺🇸' : '🇨🇦';

        // Get localized benefits based on country
        var benefits = response.country === 'US' ?
            (i18n.benefits_us || []) :
            (i18n.benefits_ca || []);

        // Localized "Visit X Store" label
        var visitLabel = (i18n.visit_store || 'Visit %s').replace('%s', response.storeName);

        // Create overlay for mobile
        var overlayHtml = '';
        if ($(window).width() <= 480) {
            overlayHtml = '<div class="wc-geo-popup-overlay" id="wc-geo-popup-overlay"></div>';
        }

        // Static skeleton only; all dynamic text is injected below via .text()/.attr()
        var popupHtml = overlayHtml +
            '<div class="wc-geo-popup-container" id="wc-geo-popup">' +
                '<div class="wc-geo-popup-header">' +
                    '<div class="wc-geo-popup-header-content">' +
                        '<span class="wc-geo-popup-flag"></span>' +
                        '<h3 class="wc-geo-popup-title"></h3>' +
                    '</div>' +
                    '<button class="wc-geo-popup-close" id="wc-geo-popup-close"></button>' +
                '</div>' +
                '<div class="wc-geo-popup-content">' +
                    '<p class="wc-geo-popup-message"></p>' +
                    '<ul class="wc-geo-popup-benefits"></ul>' +
                    '<div class="wc-geo-popup-buttons">' +
                        '<button class="wc-geo-popup-button wc-geo-popup-button-primary" id="wc-geo-popup-accept"></button>' +
                        '<button class="wc-geo-popup-button wc-geo-popup-button-secondary" id="wc-geo-popup-decline"></button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        // Add popup to body
        $('body').append(popupHtml);

        var $popup = $('#wc-geo-popup');

        // Optional logo
        if (wc_geo_redirect.logo_url && wc_geo_redirect.logo_url !== '') {
            $('<img>', {
                src: wc_geo_redirect.logo_url,
                alt: i18n.logo_alt || '',
                'class': 'wc-geo-popup-logo'
            }).prependTo($popup.find('.wc-geo-popup-header-content'));
        }

        // Fill in dynamic content as text nodes
        $popup.find('.wc-geo-popup-flag').text(flag);
        $popup.find('.wc-geo-popup-title').text(visitLabel);
        $popup.find('.wc-geo-popup-close').attr('aria-label', i18n.close || 'Close');
        $popup.find('.wc-geo-popup-message').text(response.message);
        var $benefits = $popup.find('.wc-geo-popup-benefits');
        benefits.forEach(function(benefit) {
            $('<li>').text(benefit).appendTo($benefits);
        });
        $popup.find('#wc-geo-popup-accept').text(visitLabel);
        $popup.find('#wc-geo-popup-decline').text(i18n.stay_here || 'Stay Here');

        // Unbind any existing handlers first
        $(document).off('click', '#wc-geo-popup-accept');
        $(document).off('click', '#wc-geo-popup-decline, #wc-geo-popup-close, #wc-geo-popup-overlay');

        // Handle accept button
        $(document).on('click', '#wc-geo-popup-accept', function(e) {
            e.preventDefault();

            debugLog('Accept button clicked, redirecting to:', response.redirectUrl);

            // Set cookie to remember choice
            setCookie(wc_geo_redirect.cookie_name, 'accepted', wc_geo_redirect.cookie_days);

            // Redirect to the same page on the suggested store
            if (response.redirectUrl) {
                window.location.href = response.redirectUrl + window.location.pathname + window.location.search;
            } else {
                debugError('No redirect URL provided');
            }
        });

        // Handle decline button and close button
        $(document).on('click', '#wc-geo-popup-decline, #wc-geo-popup-close, #wc-geo-popup-overlay', function(e) {
            e.preventDefault();

            debugLog('Decline/close button clicked');

            // Set cookie to remember choice
            setCookie(wc_geo_redirect.cookie_name, 'declined', wc_geo_redirect.cookie_days);

            // Hide popup with animation
            hidePopup();
        });

        // Auto-hide after 30 seconds
        setTimeout(function() {
            if ($('#wc-geo-popup').length) {
                hidePopup();
            }
        }, 30000);
    }

    /**
     * Hide the popup with animation
     */
    function hidePopup() {
        $('#wc-geo-popup').addClass('wc-geo-popup-hiding');
        $('#wc-geo-popup-overlay').addClass('wc-geo-popup-hiding');

        // Remove from DOM after animation
        setTimeout(function() {
            $('#wc-geo-popup').remove();
            $('#wc-geo-popup-overlay').remove();
        }, 300);
    }

    /**
     * Main function to check location and show popup if needed
     */
    function checkLocationAndSuggest() {
        // Check for test mode in URL (server honors these on WP_DEBUG installs only)
        var urlParams = new URLSearchParams(window.location.search);
        var testMode = urlParams.get('test_popup') === '1';
        var testCountry = urlParams.get('test_country');

        // If test_country is present, enable test mode
        if (testCountry) {
            testMode = true;
        }

        debugLog('Geo-Redirect: Starting location check...');
        debugLog('Test mode:', testMode, 'Test country:', testCountry, 'Popup delay:', wc_geo_redirect.popup_delay + 'ms');

        // Check if user has already made a choice (skip in test mode)
        if (!testMode && getCookie(wc_geo_redirect.cookie_name)) {
            debugLog('Geo-Redirect: User has already made a choice, skipping check');
            return;
        }

        // Check if popup already exists
        if ($('#wc-geo-popup').length) {
            return;
        }

        // Make AJAX call to check location
        var ajaxData = {
            action: 'wc_geo_check_location',
            nonce: wc_geo_redirect.nonce,
            test_popup: testMode ? '1' : '0'
        };

        // Add test country if present
        if (testCountry) {
            ajaxData.test_country = testCountry;
        }

        $.ajax({
            url: wc_geo_redirect.ajax_url,
            type: 'POST',
            data: ajaxData,
            success: function(response) {
                debugLog('Geo-Redirect response:', response);

                if (response.shouldSuggest) {
                    showPopup(response);
                } else {
                    debugLog('No redirect suggestion needed', response.reason ? 'Reason: ' + response.reason : '');
                }
            },
            error: function(xhr, status, error) {
                debugError('Geo-Redirect error:', error, xhr.responseText);
            }
        });
    }

    // Run on document ready
    $(document).ready(function() {
        // Get delay from settings or use default
        var delay = wc_geo_redirect.popup_delay || 2000;

        // Check for immediate test mode
        var urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('test_popup') === '1') {
            delay = 500; // Show faster in test mode
        }

        // Wait specified delay before checking
        setTimeout(checkLocationAndSuggest, delay);
    });

})(jQuery);
